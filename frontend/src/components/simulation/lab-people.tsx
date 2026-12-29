"use client";
import { createReaction } from "./lab-reaction";
import { calls, outage } from "@/store/lab";
import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  Object3D,
  Vector3,
  type Group,
  type InstancedMesh,
} from "three";
import type { Lab } from "@/store/lab";
import { advance, createWalk, type Walker } from "@/store/walking";
import { Badge } from "./appliances/air-conditioner";

const shirts = [
  "#c8943f",
  "#315879",
  "#49806d",
  "#bd6546",
  "#835683",
  "#687aaf",
].map((c) => new Color(c));
const skins = ["#cb855b", "#995d42", "#e1a779", "#af6c48"].map(
  (c) => new Color(c),
);
const black = new Color("#241d22"),
  trousers = new Color("#303849"),
  up = new Vector3(0, 1, 0);
const slots = 21;
function paint(
  m: InstancedMesh,
  p: Walker,
  helper: Object3D,
  a: Vector3,
  b: Vector3,
  time: number,
) {
  const phase = time * (6 + (p.id % 4)) + p.id * 2.3;
  const upset = time > 0 && p.z > -5.92;
  const amount = upset ? Math.min(1, time * 5) : 0;
  const yaw =
    p.yaw +
    amount *
      (p.sit * (p.id % 2 ? 1 : -1) * 0.7 + 0.24 * Math.sin(phase * 0.48));
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    sit = p.sit;
  const y =
    amount * 0.035 * Math.abs(Math.sin(phase)) +
    0.945 -
    0.35 * sit +
    0.028 * p.gait * Math.abs(Math.sin(p.stride));
  const shirt = shirts[p.id % shirts.length],
    skin = skins[p.id % skins.length];
  let n = p.id * slots;
  function place(x: number, h: number, z: number) {
    helper.position.set(p.x + x * c + z * s, h, p.z + z * c - x * s);
  }
  function draw(color: Color) {
    helper.updateMatrix();
    m.setMatrixAt(n, helper.matrix);
    m.setColorAt(n++, color);
  }
  function part(
    x: number,
    h: number,
    z: number,
    w: number,
    height: number,
    d: number,
    color: Color,
  ) {
    place(x, h, z);
    helper.rotation.set(0, yaw, 0);
    helper.scale.set(w, height, d);
    draw(color);
  }
  function limb(
    x: number,
    h: number,
    z: number,
    endY: number,
    endZ: number,
    w: number,
    color: Color,
  ) {
    place(x, h, z);
    a.copy(helper.position);
    place(x, endY, endZ);
    b.copy(helper.position);
    helper.position.lerpVectors(a, b, 0.5);
    b.sub(a);
    helper.scale.set(w, b.length() + 0.085, w);
    helper.quaternion.setFromUnitVectors(up, b.normalize());
    draw(color);
  }
  part(0, y + 0.25, 0, 0.44, 0.64, 0.32, shirt);
  part(0, y + 0.659, 0, 0.341, 0.395, 0.34, skin);
  part(0, y + 0.783, -0.028, 0.365, 0.215, 0.357, black);
  part(0, y + 0.672, -0.13, 0.33, 0.291, 0.14, black);
  part(
    0,
    y + 0.588,
    0.157,
    0.084,
    0.012 + amount * (0.038 + 0.038 * Math.abs(Math.sin(phase * 1.85))),
    0.028,
    black,
  );
  for (const side of [-1, 1]) {
    const swing = Math.sin(p.stride) * side * p.gait * (1 - sit);
    const lift = Math.max(0, Math.cos(p.stride) * side) * p.gait * (1 - sit);
    const kneeZ = 0.13 * swing + 0.075 * lift + 0.308 * sit;
    const kneeY = y - 0.444 + 0.415 * sit + 0.07 * lift;
    const footZ = 0.24 * swing + 0.31 * sit,
      footY = 0.094 + 0.115 * lift;
    const hand = 0.08 - 0.206 * swing + 0.245 * sit;
    part(0.066 * side, y + 0.669, 0.157, 0.029, 0.043, 0.027, black);
    part(0.163 * side, y + 0.65, 0, 0.058, 0.09, 0.055, skin);

    const liftArm = amount * (0.86 + 0.14 * Math.sin(phase + side * 1.5));
    const elbowY = y + 0.155 + liftArm * 0.49;
    const wristY = y - 0.078 + 0.27 * sit + liftArm * (0.946 - 0.27 * sit);
    const wristZ =
      hand * (1 - amount) +
      amount * (0.09 + 0.14 * Math.sin(phase * 0.72 + side));
    const elbowZ = hand * 0.35 * (1 - amount) + amount * 0.17;
    limb(0.208 * side, y + 0.414, 0, elbowY, elbowZ, 0.136, shirt);
    limb(0.208 * side, elbowY, elbowZ, wristY, wristZ, 0.102, skin);
    part(0.208 * side, wristY, wristZ, 0.104, 0.12, 0.108, skin);
    limb(0.107 * side, y, 0, kneeY, kneeZ, 0.174, trousers);
    limb(0.107 * side, kneeY, kneeZ, footY, footZ, 0.145, trousers);
    part(0.107 * side, footY, footZ + 0.05, 0.162, 0.135, 0.275, black);
  }
}
export default function LabPeople({ lab }: { lab: Lab }) {
  const walk = useRef<ReturnType<typeof createWalk> | null>(null);
  const tools = useRef<{ obj: Object3D; a: Vector3; b: Vector3 } | null>(null);
  const mesh = useRef<InstancedMesh>(null),
    door = useRef<Group>(null),
    teacher = useRef<Group>(null),
    ta = useRef<Group>(null);
  const offline = outage(lab);
  const stranded = new Set(calls(lab).map((i) => lab.seatIds[i] + 2));
  const panic = lab.pcs.every((on) => !on)
    ? 2
    : offline || !stranded.size
      ? 0
      : 1;
  const speech = useRef<Group>(null);
  const reaction = useRef<ReturnType<typeof createReaction> | null>(null);
  useLayoutEffect(() => {
    if ((!panic && !offline) || !speech.current) return;
    const current = createReaction(speech.current, false, panic, offline);
    reaction.current = current;
    return () => {
      current.dispose();
      reaction.current = null;
    };
  }, [offline, panic]);
  const last = useRef(new Float64Array(40).fill(-1));
  useFrame(({ invalidate, camera, size }, dt) => {
    const m = mesh.current;
    if (!m || !door.current) return;
    const state = (walk.current ??= createWalk());
    const { obj, a, b } = (tools.current ??= {
      obj: new Object3D(),
      a: new Vector3(),
      b: new Vector3(),
    });
    if (advance(state, lab, dt)) invalidate();
    const time =
      reaction.current?.frame(
        state.people,
        Math.min(dt, 0.06),
        camera,
        size.width,
        lab.chatter,
        state.caller,
        state.chat,
        state.helping,
        stranded,
      ) ?? 0;
    if (time) invalidate();
    door.current.position.x = -4.22 - state.door * 1.36;
    let dirty = false,
      highest = 0;
    for (const p of state.people) {
      const speaking = offline || panic === 2 || stranded.has(p.id);
      const talk = speaking
        ? time * (panic === 2 ? 1.65 : panic ? 1.15 : 1)
        : 0;
      const badge =
        p.id === 0 ? teacher.current : p.id === 1 ? ta.current : null;
      if (badge) {
        badge.visible = !talk && p.z > -5.92;
        badge.position.set(p.x, 2.1, p.z);
      }
      if (p.progress > 0) highest = (p.id + 1) * slots;
      const token =
        p.progress === 0
          ? 0
          : talk * 1000 +
            1 +
            p.progress +
            p.sit * 31 +
            p.yaw * 7 +
            p.lap +
            p.gait;
      if (last.current[p.id] === token) continue;
      last.current[p.id] = token;
      dirty = true;
      if (!p.progress) {
        obj.scale.setScalar(0);
        obj.updateMatrix();
        for (let j = 0; j < slots; j++)
          m.setMatrixAt(p.id * slots + j, obj.matrix);
      } else paint(m, p, obj, a, b, talk);
    }
    m.count = highest;
    if (dirty) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });
  return (
    <>
      <group ref={speech} />
      <group ref={door} position={[-4.22, 0, -5.89]}>
        <mesh position={[0, 1.14, 0]} castShadow>
          <boxGeometry args={[1.24, 2.28, 0.06]} />
          <meshStandardMaterial color="#906745" />
        </mesh>
        <mesh position={[0, 1.63, 0.037]}>
          <boxGeometry args={[0.41, 0.72, 0.02]} />
          <meshStandardMaterial color="#889faa" />
        </mesh>
        <mesh position={[0.45, 1, 0.067]}>
          <sphereGeometry args={[0.052, 12, 8]} />
          <meshStandardMaterial color="#29282b" />
        </mesh>
      </group>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, 40 * slots]}
        frustumCulled={false}
        castShadow
        receiveShadow
        raycast={() => {}}
      >
        <sphereGeometry args={[0.5, 12, 8]} />
        <meshStandardMaterial roughness={0.78} />
      </instancedMesh>
      <group ref={teacher}>
        <Badge
          text="Teacher"
          color="#ffcf83"
          size={1.16}
          position={[0, 0, 0]}
        />
      </group>
      <group ref={ta}>
        <Badge text="TA" size={0.91} position={[0, 0, 0]} />
      </group>
    </>
  );
}
