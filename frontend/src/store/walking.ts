import { type Lab, seat, calls } from "./lab";
type Point = [number, number];
const entrance: Point = [-4.22, -7.12],
  hall: Point = [-4.22, -3.33],
  post: Point = [1.57, -3.33];
const patrol: Point[] = [
  post,
  [1.57, 1.62],
  [1.57, 5.64],
  [-1.57, 5.64],
  [-1.57, 1.62],
  [-1.57, -3.33],
  post,
];
function route(points: Point[]) {
  let distance = 0;
  const nodes = points.map(([x, z], i) => {
    if (i) distance += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    return { x, z, distance };
  });
  return { nodes, distance };
}
const loop = route(patrol);
function journey(id: number) {
  if (id === 0) return route([entrance, [-4.22, -4.96], [-1.5, -4.96]]);
  if (id === 1) return route([entrance, hall, post]);
  const i = id - 2,
    [x, z] = seat(i),
    side = i >= 30;
  const aisle = side
    ? Math.sign(x) * 4.57
    : [-4.57, -1.57, -1.57, 1.57, 1.57, 4.57][i % 6];
  const end = z + (side ? 0 : 0.633);
  return route([entrance, hall, [aisle, hall[1]], [aisle, end], [x, end]]);
}
function pointAt(path: ReturnType<typeof route>, d: number) {
  let k = 1;
  while (k < path.nodes.length - 1 && path.nodes[k].distance < d) k++;
  const a = path.nodes[k - 1],
    b = path.nodes[k],
    t = (d - a.distance) / (b.distance - a.distance);
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}

const routes = Array.from({ length: 40 }, (_, i) => journey(i));
function forkDistance(
  a: ReturnType<typeof route>,
  b: ReturnType<typeof route>,
) {
  const left = a.nodes[3],
    right = b.nodes[3];
  if (left.x === right.x) return Math.min(left.distance, right.distance);
  const from = a.nodes[1];
  if ((left.x - from.x) * (right.x - from.x) > 0)
    return Math.min(a.nodes[2].distance, b.nodes[2].distance);
  return from.distance;
}
// Cross the room only in front of row one or behind the last row.
function serviceRoute(x: number, z: number, tx: number, tz: number) {
  const points: Point[] = [[x, z]];
  if (Math.abs(x - tx) > 0.001) {
    const cross =
      Math.abs(z + 3.33) + Math.abs(tz + 3.33) <=
      Math.abs(z - 5.64) + Math.abs(tz - 5.64)
        ? -3.33
        : 5.64;
    const lane =
      Math.abs(z + 3.33) < 0.001 || Math.abs(z - 5.64) < 0.001 ? z : cross;
    if (Math.abs(lane - z) > 0.001) points.push([x, lane]);
    points.push([tx, lane]);
  }
  if (Math.abs(points[points.length - 1][1] - tz) > 0.001)
    points.push([tx, tz]);
  return points.length > 1 ? route(points) : null;
}
export function createWalk() {
  return {
    door: 0,
    caller: -1,
    chat: 0,
    turn: 0,
    helping: false,
    detour: null as ReturnType<typeof route> | null,
    travel: 0,
    goal: -2,
    wait: 0,
    people: Array.from({ length: 40 }, (_, id) => ({
      id,
      path: routes[id],
      seatIndex: id - 2,
      progress: 0,
      lap: 0,
      x: entrance[0],
      z: entrance[1],
      yaw: 0,
      stride: 0,
      gait: 0,
      sit: 0,
      pause: 0,
    })),
  };
}
export type Walker = ReturnType<typeof createWalk>["people"][number];
export function advance(
  walk: ReturnType<typeof createWalk>,
  lab: Lab,
  delta: number,
) {
  const dt = Math.min(0.066, delta);
  walk.wait = Math.max(0, walk.wait - dt);
  let busy = false,
    open = false;
  const students = lab.students.some(Boolean);

  const waiting = calls(lab)
    .map((i) => lab.seatIds[i] + 2)
    .filter((id) => {
      const p = walk.people[id];
      return p.sit === 1 && lab.seatIds[p.seatIndex] + 2 === id;
    });
  if (!waiting.includes(walk.caller) || walk.chat >= 6.45) {
    if (walk.chat >= 6.45) walk.turn++;
    walk.caller = waiting.length ? waiting[walk.turn % waiting.length] : -1;
    walk.chat = 0;
  }
  const caller = walk.people[walk.caller];
  walk.helping = false;
  for (const p of walk.people) {
    const id = p.id,
      targetSeat = id >= 2 ? lab.seatIds.indexOf(id - 2) : -1;
    const active =
      id === 0 ? lab.teacher : id === 1 ? lab.ta : lab.students[targetSeat];
    if (!active && p.progress === 0) continue;
    let retreat = false,
      fork = 0;
    if (active && id >= 2 && targetSeat !== p.seatIndex) {
      const newPath = routes[targetSeat + 2];
      fork = forkDistance(p.path, newPath);
      if (p.progress <= fork) {
        p.path = newPath;
        p.seatIndex = targetSeat;
      } else retreat = true;
    }
    if (!p.progress && walk.wait > 0) {
      busy = true;
      continue;
    }
    if (!p.progress) walk.wait = 0.73;
    const atEnd = p.progress === p.path.distance;
    const seated = active && !retreat && atEnd && id >= 2;
    p.sit = Math.max(0, Math.min(1, p.sit + dt * (seated ? 2.7 : -2.7)));
    const oldX = p.x,
      oldZ = p.z;

    if (id === 1 && atEnd && ((active && caller) || walk.goal !== -2)) {
      const goal = active && caller ? caller.id : -1;
      if (walk.goal !== goal) {
        const node =
          goal >= 0 ? caller.path.nodes[3] : { x: post[0], z: post[1] };
        walk.detour = serviceRoute(p.x, p.z, node.x, node.z);
        walk.travel = 0;
        walk.goal = goal;
        p.lap = 0;
        p.pause = 0;
      }
      if (walk.detour) {
        walk.travel = Math.min(walk.detour.distance, walk.travel + dt * 1.72);
        Object.assign(p, pointAt(walk.detour, walk.travel));
        if (walk.travel >= walk.detour.distance) walk.detour = null;
      } else if (goal < 0) walk.goal = -2;
      else {
        walk.helping = true;
        walk.chat += dt;
      }
      busy = true;
    } else if (id === 1 && atEnd && ((active && students) || p.lap > 0)) {
      const roam = active && students;
      const direction = roam || p.lap > loop.distance / 2 ? 1 : -1;
      if (roam && p.pause > 0) p.pause -= dt;
      else {
        const next = p.lap + direction * dt * (roam ? 1.04 : 1.72);
        if (
          roam &&
          loop.nodes.some((n) => p.lap < n.distance && next >= n.distance)
        )
          p.pause = 1.15;
        p.lap = next >= loop.distance || next <= 0 ? 0 : next;
      }
      Object.assign(p, pointAt(loop, p.lap));
      busy = true;
    } else if (p.sit === 0 && (!active || !atEnd || retreat)) {
      const next = Math.min(
        p.path.distance,
        Math.max(
          retreat ? fork : 0,
          p.progress + (active && !retreat ? 1 : -1) * dt * 1.82,
        ),
      );
      const dest = pointAt(p.path, next);
      // Give people ahead of us space at the shared door and aisle merges.
      const waiting =
        !active &&
        walk.people.some(
          (q) =>
            q !== p &&
            q.progress > 0 &&
            q.progress < p.progress &&
            q.progress < 2.1 &&
            Math.hypot(q.x - dest.x, q.z - dest.z) < 0.61,
        );
      if (!waiting) {
        p.progress = next;
        Object.assign(p, dest);
      }
      busy = true;
    }
    if (p.progress > 0 && p.progress < 2.12) open = true;
    const dx = p.x - oldX,
      dz = p.z - oldZ,
      dist = Math.hypot(dx, dz);
    const moving = dist > 0.00001;
    p.stride += dist * 7.6;
    p.gait += (Number(moving) - p.gait) * Math.min(1, dt * 14);
    const target = moving
      ? Math.atan2(dx, dz)
      : walk.helping && id === 1
        ? Math.atan2(caller.x - p.x, caller.z - p.z)
        : walk.helping && id === walk.caller
          ? Math.atan2(walk.people[1].x - p.x, walk.people[1].z - p.z)
          : id === 0
            ? 0
            : id === 1
              ? p.lap
                ? Math.sign(p.x) * 1.5
                : -0.34
              : p.seatIndex < 30
                ? Math.PI
                : p.x < 0
                  ? 1.83
                  : -1.83;
    const diff = Math.atan2(Math.sin(target - p.yaw), Math.cos(target - p.yaw));
    p.yaw += diff * Math.min(1, dt * 14);
    if (
      Math.abs(diff) > 0.002 ||
      p.gait > 0.001 ||
      (p.sit > 0 && p.sit < 1) ||
      !active
    )
      busy = true;
  }
  walk.door = Math.max(0, Math.min(1, walk.door + (open ? 1 : -1) * dt * 3.4));
  return walk.caller >= 0 || busy || (walk.door > 0 && walk.door < 1);
}
