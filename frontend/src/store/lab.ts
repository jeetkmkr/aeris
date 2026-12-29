import type { DeviceState, RoomConfig } from "@/types/simulation";
export const labSize = { length: 11, width: 12, height: 3.8 };
export type Lab = {
  teacher: boolean;
  ta: boolean;
  students: boolean[];
  seatIds: number[];
  acs: { on: boolean; temp: number }[];
  fans: { on: boolean; speed: number }[];
  lights: boolean[];
  chatter: boolean;
  routers: boolean[];
  pcs: boolean[];
  previous: { devices: DeviceState; room: RoomConfig };
};
export function newLab(room: RoomConfig, devices: DeviceState): Lab {
  return {
    teacher: true,
    ta: true,
    seatIds: Array.from({ length: 38 }, (_, i) => i),
    students: Array(38).fill(false),
    acs: Array.from({ length: 6 }, () => ({ on: true, temp: 24 })),
    fans: Array.from({ length: 5 }, () => ({ on: true, speed: 3 })),
    lights: [true, true, true],
    chatter: true,
    routers: [true, true, true, true],
    pcs: Array(30).fill(true),
    previous: { room, devices },
  };
}
export const countLab = (l: Lab) =>
  Number(l.teacher) + Number(l.ta) + l.students.filter(Boolean).length;
export function changeCount(l: Lab, add: boolean, studentsOnly = false): Lab {
  const students = [...l.students];
  if (!add) {
    const i = students.lastIndexOf(true);
    if (i >= 0) {
      students[i] = false;
      return { ...l, students };
    }
    if (studentsOnly) return l;
    return l.ta ? { ...l, ta: false } : { ...l, teacher: false };
  }
  const i = students.indexOf(false);
  if (!studentsOnly && (i < 0 || !students.includes(true))) {
    if (!l.teacher) return { ...l, teacher: true };
    if (!l.ta) return { ...l, ta: true };
  }
  if (i >= 0) students[i] = true;
  return { ...l, students };
}
export function replaceAt<T>(list: T[], i: number, value: T) {
  return list.map((v, j) => (j === i ? value : v));
}
export function labState(lab: Lab, devices: DeviceState) {
  const running = lab.fans.filter((f) => f.on);
  return {
    lab,
    room: { ...labSize, occupants: countLab(lab) },
    devices: {
      ...devices,
      heater: false,
      ac: lab.acs.some((a) => a.on),
      fan: running.length > 0,
      fanSpeed: Math.max(0, ...running.map((f) => f.speed)),
      lights: lab.lights.some(Boolean),
      computer: lab.pcs.some(Boolean),
    },
  };
}
export const windowCenters = [-3.6, 0, 3.6];
export const acs = [
  [-3, -5.83, 0],
  [3, -5.83, 0],
  [-5.33, -3, Math.PI / 2],
  [-5.33, 3, Math.PI / 2],
  [5.33, -3, -Math.PI / 2],
  [5.33, 3, -Math.PI / 2],
];
export const fans = [
  [0, -3.5],
  [-2.55, 1.6],
  [2.55, 1.6],
  [-2.55, 4.62],
  [2.55, 4.62],
];
export const strips = [-3.25, 0, 3.25];
export function seat(i: number) {
  if (i >= 30)
    return [(i % 2 ? 1 : -1) * 5.06, -2.15 + Math.floor((i - 30) / 2) * 2.15];
  return [
    (Math.floor((i % 6) / 2) - 1) * 3.14 + (i % 2 ? 0.55 : -0.55),
    -2.32 + Math.floor(i / 6) * 1.67,
  ];
}

export function outage(l: Lab) {
  return l.routers.length === 4 && l.routers.every((on) => !on);
}

// An assignment reserves the destination while the same avatar walks there.
export function assignPCs(lab: Lab) {
  const students = [...lab.students],
    seatIds = [...lab.seatIds];
  for (let i = 0; i < 30; i++) {
    if (!students[i] || lab.pcs[i]) continue;
    const [x, z] = seat(i);
    let best = -1,
      distance = Infinity;
    for (let j = 0; j < 30; j++) {
      if (!lab.pcs[j] || students[j]) continue;
      const [u, v] = seat(j),
        d = Math.hypot(x - u, z - v);
      if (d < distance) {
        best = j;
        distance = d;
      }
    }
    if (best < 0) continue;
    students[best] = true;
    students[i] = false;
    [seatIds[i], seatIds[best]] = [seatIds[best], seatIds[i]];
  }
  return { ...lab, students, seatIds };
}
export function calls(l: Lab) {
  return l.pcs.flatMap((on, i) => (!on && l.students[i] ? [i] : []));
}
