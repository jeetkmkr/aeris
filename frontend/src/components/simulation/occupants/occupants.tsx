"use client";
import { Suspense, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, MathUtils } from "three";
import { useSimulationStore } from "@/providers/simulation-provider";
import { AvatarAsset, AvatarBoundary, AvatarPerson } from "./avatar-model";
import {heaterPosition} from "@/store/simulation-store";
import { RESIDENT_POSE } from "./avatar-pose";

const palette = [
  ["#cf8639", "#efad82", "#bc793d"],
  ["#c56343", "#d79968", "#32221e"],
  ["#596dba", "#79432d", "#1c1514"],
  ["#d59b39", "#bd7950", "#39231a"],
  ["#9262a2", "#e3ae84", "#251e21"],
  ["#548458", "#975538", "#191518"],
] as const;
function Ball({
  p,
  s,
  c,
}: {
  p: [number, number, number];
  s: [number, number, number];
  c: string;
}) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color={c} roughness={0.85} />
    </mesh>
  );
}
function Person({ id }: { id: number }) {
  const [shirt, skin, hair] = palette[id];
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002}>
        <circleGeometry args={[0.235, 24]} />
        <meshBasicMaterial
          color="#190f09"
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>
      <group name="body">
        <Ball p={[0, 0.86, 0]} s={[0.166, 0.138, 0.13]} c="#293341" />
        <mesh position-y={1.125} castShadow>
          <cylinderGeometry args={[0.197, 0.16, 0.51, 14]} />
          <meshStandardMaterial color={shirt} />
        </mesh>
        <Ball p={[0, 1.36, 0]} s={[0.206, 0.086, 0.187]} c={shirt} />
        <Ball p={[0, 1.446, 0]} s={[0.077, 0.105, 0.077]} c={skin} />

        <Ball p={[0, 1.37, 0.036]} s={[0.114, 0.068, 0.167]} c="#514039" />
        {[-1, 1].map((d) => (
          <group
            key={d}
            rotation-z={-d * 0.37}
            position={[d * 0.076, 1.303, 0.176]}
          >
            <Ball p={[0, 0, 0]} s={[0.024, 0.128, 0.019]} c={shirt} />
          </group>
        ))}
        <group name="head" position-y={1.48}>
          <Ball p={[0, 0.165, 0.004]} s={[0.198, 0.235, 0.179]} c={skin} />
          <Ball p={[0, 0.223, -0.076]} s={[0.209, 0.205, 0.143]} c={hair} />
          {id % 2 === 1 && (
            <Ball p={[0, 0.24, -0.215]} s={[0.125, 0.118, 0.097]} c={hair} />
          )}
          <Ball p={[0, 0.326, 0.046]} s={[0.189, 0.092, 0.131]} c={hair} />
          {id === 0 && (
            <group rotation-x={0.04}>
              <Ball
                p={[0, 0.358, -0.013]}
                s={[0.239, 0.122, 0.233]}
                c="#3a3031"
              />
              <Ball
                p={[0, 0.331, 0.127]}
                s={[0.221, 0.028, 0.158]}
                c="#292327"
              />
              <Ball
                p={[0, 0.48, -0.01]}
                s={[0.023, 0.014, 0.023]}
                c="#2a2322"
              />
            </group>
          )}
          {[-1, 1].map((d) => (
            <group key={d}>
              <Ball
                p={[d * 0.193, 0.149, 0.003]}
                s={[0.037, 0.059, 0.043]}
                c={skin}
              />
              <Ball
                p={[d * 0.174, 0.243, 0.068]}
                s={[0.034, 0.087, 0.049]}
                c={hair}
              />
              <group
                position={[d * 0.082, 0.253, 0.157]}
                rotation-z={-d * 0.11}
              >
                <Ball p={[0, 0, 0]} s={[0.052, 0.016, 0.015]} c="#472f29" />
              </group>
              <group name={"eye" + d} position={[d * 0.078, 0.199, 0.171]}>
                <Ball p={[0, 0, 0]} s={[0.015, 0.026, 0.012]} c="#24191b" />
                <Ball
                  p={[-0.004, 0.009, 0.011]}
                  s={[0.004, 0.005, 0.003]}
                  c="white"
                />
              </group>
            </group>
          ))}
          {(id === 0 || id === 3) && (
            <group>
              <Ball
                p={[0, 0.046, 0.034]}
                s={[0.183, 0.135, 0.153]}
                c="#51332e"
              />
              {[-1, 1].map((d) => (
                <Ball
                  key={d}
                  p={[d * 0.154, 0.093, 0.058]}
                  s={[0.034, 0.086, 0.06]}
                  c="#51332e"
                />
              ))}
            </group>
          )}
          <Ball p={[0, 0.157, 0.185]} s={[0.031, 0.074, 0.039]} c={skin} />
          <group
            name="smile"
            position={[0, 0.041, id === 0 || id === 3 ? 0.187 : 0.15]}
          >
            <Ball p={[0, 0, 0]} s={[0.06, 0.035, 0.015]} c="#552322" />
            <Ball p={[0, 0.012, 0.009]} s={[0.049, 0.011, 0.009]} c="#fff8ed" />
            <Ball
              p={[0, -0.016, 0.011]}
              s={[0.033, 0.009, 0.006]}
              c="#ed8579"
            />
          </group>
        </group>
        {[-1, 1].map((d) => (
          <group key={d}>
            <group name={"leg" + d} position={[d * 0.092, 0.84, 0]}>
              <Ball p={[0, -0.2, 0]} s={[0.087, 0.256, 0.096]} c="#293341" />
              <group name={"knee" + d} position-y={-0.39}>
                <Ball p={[0, -0.166, 0]} s={[0.069, 0.22, 0.071]} c="#303c4b" />
                <Ball
                  p={[0, -0.378, 0.044]}
                  s={[0.079, 0.067, 0.142]}
                  c="#493932"
                />
              </group>
            </group>
            <group
              name={"arm" + d}
              position={[d * 0.209, 1.339, 0]}
              rotation-z={d * 0.105}
            >
              <Ball p={[0, -0.1, 0]} s={[0.077, 0.17, 0.082]} c={shirt} />
              <Ball p={[0, -0.255, 0]} s={[0.063, 0.117, 0.066]} c={shirt} />
              <group name={"elbow" + d} position-y={-0.315}>
                <Ball p={[0, -0.125, 0]} s={[0.057, 0.158, 0.059]} c={shirt} />
                <Ball p={[0, -0.284, 0]} s={[0.052, 0.075, 0.052]} c={skin} />
                {d === 1 && (
                  <group
                    name="phone"
                    position={[0, -0.335, 0.02]}
                    rotation-x={-0.45}
                  >
                    <mesh>
                      <boxGeometry args={[0.102, 0.18, 0.018]} />
                      <meshStandardMaterial color="#171827" />
                    </mesh>
                    <mesh position-z={0.01}>
                      <planeGeometry args={[0.088, 0.158]} />
                      <meshBasicMaterial color="#83d7fa" />
                    </mesh>
                  </group>
                )}
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
const residentColors = [
  ["#bd8846", "#b37c58", "#302b26"],
  ["#a65a42", "#d09b76", "#32221e"],
  ["#52668e", "#794b36", "#211b17"],
  ["#b99a50", "#bd7950", "#392e26"],
  ["#766184", "#e0ad8d", "#3a2d2a"],
  ["#53775c", "#975e43", "#211b18"],
] as const;

function actor() {
  return { joints: new Map<string, Group>(), yaw: 0, chair: 0 };
}
function animate(
  root: Group,
  a: ReturnType<typeof actor>,
  time: number,
  dt: number,
  yaw: number,
  walk: number,
  solo: boolean,
  talk: boolean,
  chair: number,
  resident: boolean,
) {
  if (!a.joints.size)
    root.traverse((o) => {
      if (o.name) a.joints.set(o.name, o as Group);
    });
  const joint = (n: string) => a.joints.get(n)!;
  const ease = (x: number, y: number) => MathUtils.damp(x, y, 9, dt);
  a.yaw +=
    Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)) *
    (1 - Math.exp(-10 * dt));
  root.rotation.y = a.yaw;

  const glance = chair * Math.pow(Math.max(0, Math.cos(time * 0.79)), 3);
  const blink = Math.sin(time * 1.56) > 0.991 ? 0.12 : 1;
  joint("smile").scale.y = talk ? 0.85 + 0.16 * Math.sin(time * 10) : 0.86;
  for (const d of [-1, 1]) joint("eye" + d).scale.y = blink;
  const cadence = resident ? RESIDENT_POSE.cadence : 8.6;
  const wave = Math.sin(time * cadence);
  joint("body").position.y =
    -(resident ? RESIDENT_POSE.bodyDrop : 0.255) * chair +
    walk * (resident ? 0.016 : 0.038) * Math.abs(wave) +
    0.004 * Math.sin(time * 2.4);
  joint("head").rotation.x = ease(
    joint("head").rotation.x,
    chair > 0.5
      ? 0.08 - 0.23 * glance
      : solo
        ? 0.2 + 0.035 * Math.sin(time * 1.7)
        : 0.04 * Math.sin(time * (talk ? 3 : 2)),
  );
  joint("head").rotation.y = ease(
    joint("head").rotation.y,
    0.07 * Math.sin(time * 1.25) - 0.9 * glance,
  );
  joint("phone").visible = solo && chair < 0.1;
  for (const d of [-1, 1]) {
    const gesturing = d === 1 && talk;
    const arm = joint("arm" + d),
      elbow = joint("elbow" + d);
    joint("leg" + d).rotation.x =
      chair * (resident ? RESIDENT_POSE.thigh : -1.52) +
      d * wave * (resident ? 0.4 : 0.48) * walk;
    joint("knee" + d).rotation.x =
      chair * (resident ? RESIDENT_POSE.knee : 1.35) +
      Math.max(0, d * Math.cos(time * cadence)) * 0.48 * walk;
    arm.rotation.x = ease(
      arm.rotation.x,
      chair > 0.5
        ? (resident ? RESIDENT_POSE.shoulder : -0.73) +
            0.026 * Math.sin(time * 6 + d)
        : walk
          ? -d * wave * (resident ? 0.33 : 0.46)
          : solo && d === 1
            ? -0.55
            : gesturing
              ? -0.4 - 0.16 * Math.sin(time * 3.1)
              : -0.09,
    );
    elbow.rotation.x = ease(
      elbow.rotation.x,
      chair > 0.5
        ? (resident ? RESIDENT_POSE.elbow : -0.63) -
            0.045 * Math.sin(time * 6 + d)
        : solo && d === 1
          ? -1.32
          : gesturing
            ? -0.85 - 0.23 * Math.cos(time * 3.1)
            : -0.19,
    );
    arm.rotation.z = ease(
      arm.rotation.z,
      d * (gesturing ? 0.28 : resident ? 0.075 : 0.105),
    );
  }
}

function OccupantCrowd({ model }: { model?: Group }) {
  const room = useSimulationStore((s) => s.room);
  const computer = useSimulationStore((s) => s.devices.computer);
  const crowd = useRef<Group>(null);
  const sim = useRef({
    count: 1,
    dir: 0,
    progress: 0,
    time: 0,
    actors: palette.map(actor),
  });
  useFrame((state, delta) => {
    if (!crowd.current) return;
    const s = sim.current,
      dt = Math.min(delta, 0.06);
    const target = Math.min(6, Math.max(0, Math.round(room.occupants)));
    s.time += dt;
    if(location.pathname==="/"){
      crowd.current.children.forEach((o,i)=>{o.visible=i===0;});
      const root=crowd.current.children[0] as Group;
      const actor=s.actors[0], t=s.time;
      root.position.set(.72,0,.34);
      animate(root,actor,t,dt,.78,0,false,false,0,!!model);
      const lift=matchMedia("(prefers-reduced-motion: reduce)").matches?0:
        MathUtils.smoothstep(t,.3,1)*(1-MathUtils.smoothstep(t,3,3.8));
      const arm=actor.joints.get("arm-1")!, elbow=actor.joints.get("elbow-1")!;
      arm.rotation.set(-.12,0,-.08-lift*1.06);
      elbow.rotation.set(-.19,0,-lift*(1.55+.38*Math.sin(8*t)));
      if(t<4) state.invalidate();
      return;
    }
    if (!s.dir) s.dir = Math.sign(target - s.count);
    if (s.dir) {
      s.progress += dt / 1.85;
      if (s.progress >= 1) {
        s.count += s.dir;
        s.dir = 0;
        s.progress = 0;
      }
    }
    const { length: L, width: W } = room;
    const compact = L < 3.4;
    const scale = compact
      ? 0.76
      : Math.min(1, (L - 2.22) / 1.52, (W - (W >= 3 ? 1.67 : 0)) / 1.89);
    const x = compact ? 0 : L / 2 - 0.81 * scale;
    const z = W / 2 - 0.97 * scale;
    const point = (i: number) => [
      x + (i % 2 ? 1 : -1) * 0.407 * scale,
      z + (Math.floor(i / 2) - 1) * 0.605 * scale - (i%2 ? 0.64*scale:0),
    ];
    const moving = s.dir === 1 ? s.count : s.dir === -1 ? s.count - 1 : -1;
    const seated = s.count + (s.dir < 0 ? -1 : 0);
    const speaker = Math.floor(s.time / 3.2) % Math.max(1, seated);
    for (let i = 0; i < 6; i++) {
      const root = crowd.current.children[i] as Group;
      const walking = i === moving;
      root.visible = i < seated || walking;
      if (!root.visible) continue;
      const [px, pz] = point(i);
      const t = walking ? (s.dir > 0 ? s.progress : 1 - s.progress) : 1;
      const entry = W / 2 + 0.32;
      const pzNow = entry + (pz - entry) * t;
      const [tx, tz] =
        i === speaker ? point((i + 1) % Math.max(1, seated)) : point(speaker);
      const solo = seated === 1 && !walking;

      const a = s.actors[i];
      const atDesk = solo && computer && L >= 3.4 && W >= 3 && target === 1;
      a.chair = MathUtils.damp(a.chair, atDesk ? 1 : 0, 6, dt);
      const chair = a.chair;
      const yaw =
        chair > 0.45
          ? Math.PI - 0.14
          : walking
            ? s.dir > 0
              ? Math.PI
              : 0
            : solo
              ? 0.68
              : Math.atan2(tx - px, tz - pz);
      if (walking && t < 0.035) s.actors[i].yaw = yaw;
      // Route the entry lane around the heater footprint plus a walking stride.
      const [hx,,hz]=heaterPosition(L,W);
      const zNow=MathUtils.lerp(pzNow,-W/2+1.36,chair);
      const xNow=MathUtils.lerp(px,L/2-0.95,chair);
      const clearance=0.26+0.41*scale;
      const lane=MathUtils.smoothstep(hz-zNow,clearance,clearance+0.42);
      // Keep the outer occupant behind the heater instead of stacking two
      // people in the entry lane when the room is full.
      const safeX=MathUtils.lerp(Math.min(xNow,hx-clearance),xNow,lane);
      root.position.set(safeX,0.018,zNow);
      root.scale.setScalar(
        MathUtils.lerp(scale, 1, chair) * (1 - i * 0.018) * Math.min(1, t * 9),
      );
      animate(
        root,
        s.actors[i],
        s.time + i * 0.51,
        dt,
        yaw,
        walking ? 1 : 0,
        solo,
        !walking && seated > 1 && speaker === i,
        chair,
        !!model,
      );
    }
    if (s.count || s.dir || target) state.invalidate();
  });
  return (
    <group ref={crowd}>
      {palette.map(([c], i) =>
        model ? (
          <AvatarPerson
            key={c}
            model={model}
            id={i}
            colors={residentColors[i]}
          />
        ) : (
          <Person id={i} key={c} />
        ),
      )}
    </group>
  );
}

export default function Occupants() {
  return (
    <AvatarBoundary fallback={<OccupantCrowd />}>
      <Suspense fallback={<OccupantCrowd />}>
        <AvatarAsset>
          {(model) => <OccupantCrowd key="resident-glb" model={model} />}
        </AvatarAsset>
      </Suspense>
    </AvatarBoundary>
  );
}
