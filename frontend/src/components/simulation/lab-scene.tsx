"use client";
import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import {
  Color,
  MathUtils,
  Object3D,
  type Group,
  type InstancedMesh,
  Vector3,
} from "three";
import {
  type Lab,
  acs,
  fans,
  strips,
  seat,
  windowCenters,
  replaceAt,
} from "@/store/lab";
import { estimatePower } from "@/store/simulation-store";
import { useSimulationStore } from "@/providers/simulation-provider";
import LabPeople from "./lab-people";
import { Badge } from "./appliances/air-conditioner";
import { CityView } from "./room/walls";
import Curtains from "./environment/curtains";

type XYZ = [number, number, number];
type Part = { p: XYZ; s: XYZ; c: string; rot: XYZ };
function Batch({
  parts,
  round = false,
  bright = false,
}: {
  parts: Part[];
  round?: boolean;
  bright?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const helper = new Object3D(),
      tint = new Color();
    parts.forEach(({ p, s, c, rot }, i) => {
      helper.position.set(...p);
      helper.scale.set(...s);
      helper.rotation.set(...rot);
      helper.updateMatrix();
      m.setMatrixAt(i, helper.matrix);
      m.setColorAt(i, tint.set(c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    invalidate();
  }, [parts, invalidate]);
  if (!parts.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, parts.length]}
      castShadow={!bright}
      receiveShadow
      raycast={() => {}}
    >
      {round ? <sphereGeometry args={[0.5, 12, 9]} /> : <boxGeometry />}
      {bright ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial roughness={0.72} />
      )}
    </instancedMesh>
  );
}
export function furniture(l: Lab) {
  const boxes: Part[] = [],
    balls: Part[] = [],
    screens: Part[] = [];
  function add(to: Part[]) {
    return (p: XYZ, s: XYZ, c: string, rot: XYZ = [0, 0, 0]) =>
      to.push({ p, s, c, rot });
  }
  const box = add(boxes),
    ball = add(balls),
    glow = add(screens);
  const oak = "#bc8b5d",
    metal = "#363940",
    ink = "#1c2028",
    wall = "#e1dfd8";
  box([0, -0.115, 0], [11.24, 0.23, 12.24], "#474549");
  box([0, -0.013, 0], [11, 0.04, 12], "#cacdc9");
  for (let i = -5; i <= 5; i++)
    box([i, 0.008, 0], [0.009, 0.002, 12], "#939b99");
  for (let i = -5; i < 6; i++)
    box([0, 0.008, i], [11, 0.002, 0.009], "#939b99");

  box([-5.145, 1.9, -6.07], [0.95, 3.8, 0.14], wall);
  box([1.005, 1.9, -6.07], [9.23, 3.8, 0.14], wall);
  box([-4.22, 3.05, -6.07], [1.22, 1.5, 0.14], wall);
  for (const x of [-4.86, -3.58])
    box([x, 1.16, -5.977], [0.07, 2.32, 0.09], metal);
  box([-4.22, 2.32, -5.977], [1.35, 0.08, 0.09], metal);
  box([-4.22, -0.06, -6.82], [1.37, 0.12, 1.65], metal);
  for (const x of [-4.91, -3.53]) box([x, 1.17, -6.86], [0.06, 2.34, 1.5], ink);
  box([-4.22, 1.16, -7.59], [1.4, 2.32, 0.08], ink);
  box([-4.22, 2.29, -6.86], [1.4, 0.08, 1.5], ink);

  box([-5.57, 1.9, 0], [0.14, 3.8, 12], wall);
  box([5.57, 0.532, 0], [0.14, 1.064, 12], wall);
  box([5.57, 3.257, 0], [0.14, 1.086, 12], wall);
  for (const z of [-5.425, -1.8, 1.8, 5.425])
    box([5.57, 1.889, z], [0.14, 1.65, Math.abs(z) > 5 ? 1.15 : 1.1], wall);
  for (const z of windowCenters) {
    for (const offset of [-1.25, 0, 1.25])
      box([5.47, 1.889, z + offset], [0.065, 1.7, 0.05], metal);
    for (const y of [1.064, 2.714])
      box([5.47, y, z], [0.09, 0.05, 2.58], metal);
    box([5.4, 1.025, z], [0.25, 0.052, 2.7], oak);
  }
  box([0, 1.88, -5.95], [5.9, 1.76, 0.1], metal);
  box([0, 1.88, -5.887], [5.81, 1.67, 0.035], "#102832");
  box([0, 1.01, -5.8], [5.9, 0.046, 0.19], "#8b8985");
  for (let j = 0; j < 6; j++) {
    box(
      [-0.95, 2.36 - j * 0.151, -5.859],
      [1.6 - (j % 3) * 0.24, 0.025, 0.008],
      "#c5e6ef",
    );
    box(
      [0.55 + j * 0.27, 1.42 + j * 0.061, -5.859],
      [0.17, 0.23 + j * 0.122, 0.01],
      j % 2 ? "#58e9bb" : "#549dea",
    );
  }
  box([-1.5, 0.55, -4.18], [1.36, 1.08, 0.54], oak);
  box([-1.5, 1.11, -4.18], [1.46, 0.07, 0.66], "#85583e");
  for(const x of [-5.48,5.48]) box([x,.08,0],[.04,.15,12],metal);
  box([.95,.08,-5.98],[9.1,.15,.04],metal);
  for(let j=-8;j<=8;j++) box([-1.5+j*.075,.55,-3.9],[.03,1,.03], "#85583e");
  box([-1.5,1.16,-4.18],[.5,.03,.32],metal);
  box([-1.5,1.32,-4.03],[.5,.32,.025],ink);
  for (let i = 0; i < 30; i++) {
    const [x, z] = seat(i);
    if (i % 2 === 0) {
      box([x + 0.55, 0.76, z], [2.29, 0.075, 0.77], "#d6ab79");
      for (const dx of [-0.49, 1.59])
        for (const dz of [-0.29, 0.29])
          box([x + dx, 0.38, z + dz], [0.052, 0.76, 0.052], metal);
      box([x + 0.55, 0.56, z - 0.29], [2.12, 0.17, 0.045], oak);
    }
    box([x + 0.339, 0.44, z], [0.185, 0.43, 0.37], ink);
    box(
      [x + 0.34, 0.57, z + 0.19],
      [0.11, 0.018, 0.012],
      l.pcs[i] ? "#47cbed" : metal,
    );
    box([x, 0.816, z - 0.16], [0.28, 0.03, 0.17], metal);
    box([x, 0.93, z - 0.16], [0.05, 0.21, 0.05], metal);
    box([x, 1.13, z - 0.16], [0.642, 0.376, 0.047], ink);
    glow(
      [x, 1.13, z - 0.133],
      [0.606, 0.338, 0.01],
      l.pcs[i] ? "#163658" : "#10151c",
    );
    if(l.pcs[i]) for(let j=0;j<5;j++) glow([x-.08,1.24-j*.05,z-.124],[.24+.08*((i+j)%3),.016,.003],j%2?"#68ecc1":"#80bbff");
    for(let j=0;j<4;j++) box([x,.829,z+.13+j*.033],[.37,.009,.023],metal);
    for(const d of [-1,1]) {
      box([x+d*.24,.57,z+.67],[.035,.21,.04],ink);
      box([x+d*.24,.68,z+.67],[.055,.04,.29],metal);
      for(const a of [-1,1]) ball([x+d*.19,.05,z+.667+a*.16],[.08,.085,.08],ink);
    }
    box([x, 0.813, z + 0.18], [0.397, 0.027, 0.145], ink);
    ball([x + 0.286, 0.82, z + 0.18], [0.08, 0.042, 0.117], metal);
    box([x, 0.485, z + 0.669], [0.475, 0.091, 0.45], metal);
    box([x, 0.747, z + 0.88], [0.463, 0.493, 0.083], ink, [-0.09, 0, 0]);
    box([x, 0.248, z + 0.667], [0.068, 0.46, 0.068], metal);
    for (const a of [0.69, -0.69])
      box([x, 0.065, z + 0.667], [0.55, 0.055, 0.055], metal, [0, a, 0]);
  }
  for (let i = 30; i < 38; i++) {
    const [x, z] = seat(i);
    ball([x, 0.5, z], [0.447, 0.095, 0.447], oak);
    for (const dx of [-0.127, 0.127])
      for (const dz of [-0.127, 0.127])
        box([x + dx, 0.25, z + dz], [0.035, 0.485, 0.035], metal);
  }
  return { boxes, balls, screens };
}
function Rotor({ speed }: { speed: number }) {
  const rotor = useRef<Group>(null);
  useFrame(({ invalidate }, dt) => {
    if (speed && rotor.current) {
      rotor.current.rotation.y -= Math.min(dt, 0.055) * speed * 2.1;
      invalidate();
    }
  });
  return (
    <group ref={rotor}>
      <mesh>
        <cylinderGeometry args={[0.147, 0.121, 0.14, 18]} />
        <meshStandardMaterial color="#24262b" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
          <RoundedBox
            args={[0.63, 0.034, 0.135]}
            position={[0.398, 0, 0]}
            radius={0.016}
            smoothness={1}
          >
            <meshStandardMaterial color="#373740" />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}
function Heat({ lab, sun }: { lab: Lab; sun: number }) {
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const colors = useMemo(() => {
    const c = new Color(),
      data = new Float32Array(81 * 81 * 3);
    const cool = new Color("#187ff2"),
      warm = new Color("#ff6938"),
      neutral = new Color("#344961");
    const mix =
      lab.fans.reduce((sum, f) => sum + (f.on ? f.speed : 0), 0) /
      (lab.fans.length * 5);
    for (let j = 0; j <= 80; j++)
      for (let i = 0; i <= 80; i++) {
        const x = 11 * (i / 80 - 0.5),
          z = 12 * (j / 80 - 0.5);
        const spot = (a: number, b: number, r: number) =>
          Math.exp(-((a - x) ** 2 + (b - z) ** 2) / (r * r));
        let value = sun * spot(5, 0, 4);
        lab.acs.forEach((ac, k) => {
          if (ac.on) {
            const [a, b, angle] = acs[k];
            value -=
              MathUtils.clamp((indoor - ac.temp) / 3, 0, 1.3) *
              spot(a + Math.sin(angle), b + Math.cos(angle), 2 + mix);
          }
        });
        lab.students.forEach((on, k) => {
          const [a, b] = seat(k);
          if (on) value += 0.16 * spot(a, b + 0.45, 0.72);
          if (lab.pcs[k]) value += 0.32 * spot(a, b, 0.83);
        });
        lab.lights.forEach((on, k) => {
          if (on) value += 0.08 * spot(strips[k], 0, 2);
        });
        if (lab.teacher) value += 0.19 * spot(-1.5, -4.81, 0.75);
        if (lab.ta) value += 0.19 * spot(1.565, -3.81, 0.75);
        c.copy(neutral)
          .lerp(
            value < 0 ? cool : warm,
            Math.min(1, Math.abs(value) / (1 + mix * 0.3)),
          )
          .toArray(data, 3 * (j * 81 + i));
      }
    return data;
  }, [lab, indoor, sun]);
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.023, 0]}
      raycast={() => {}}
    >
      <planeGeometry args={[11, 12, 80, 80]}>
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </planeGeometry>
      <meshBasicMaterial
        vertexColors
        transparent
        opacity={0.91}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}
function Streams({ lab }: { lab: Lab }) {
  const ref = useRef<InstancedMesh>(null);
  const helper = useMemo(
    () => ({
      obj: new Object3D(),
      up: new Vector3(0, 1, 0),
      dir: new Vector3(),
      cold: new Color("#25ddff"),
      purple: new Color("#cb93ff"),
    }),
    [],
  );
  useFrame(({ clock, invalidate }) => {
    const m = ref.current;
    if (!m) return;
    const { obj, up, dir, cold, purple } = helper;
    let n = 0;
    function draw(t: number, color: Color) {
      obj.quaternion.setFromUnitVectors(up, dir.normalize());
      obj.scale.setScalar(Math.min(1, t * 10, (1 - t) * 10));
      obj.updateMatrix();
      m!.setMatrixAt(n, obj.matrix);
      m!.setColorAt(n++, color);
    }
    lab.acs.forEach((a, i) => {
      if (!a.on) return;
      const [x, z, yaw] = acs[i];
      for (let j = 0; j < 6; j++) {
        const t = (clock.elapsedTime * 0.27 + j / 6) % 1,
          dx = Math.sin(yaw),
          dz = Math.cos(yaw),
          offset = (j % 2 ? 1 : -1) * (0.2 + 0.35 * t);
        obj.position.set(
          x + dx * (0.2 + 3.3 * t) + dz * offset,
          3.09 - 1.83 * t,
          z + dz * (0.2 + 3.3 * t) - dx * offset,
        );
        dir.set(dx, -0.56, dz);
        draw(t, cold);
      }
    });
    lab.fans.forEach((fan, i) => {
      if (!fan.on) return;
      const [x, z] = fans[i];
      for (let j = 0; j < 6; j++) {
        const t = (clock.elapsedTime * (0.12 + 0.075 * fan.speed) + j / 6) % 1,
          a = j * Math.PI + 1.7 * t,
          r = 0.25 + 0.65 * t;
        obj.position.set(
          x + r * Math.cos(a),
          2.99 - 2 * t,
          z + r * Math.sin(a),
        );
        dir.set(
          0.65 * Math.cos(a) - 1.7 * r * Math.sin(a),
          -2,
          0.65 * Math.sin(a) + 1.7 * r * Math.cos(a),
        );
        draw(t, purple);
      }
    });
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    if (n) invalidate();
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, (acs.length + fans.length) * 6]}
      frustumCulled={false}
      raycast={() => {}}
    >
      <coneGeometry args={[0.063, 0.21, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
export default function LabScene({ lab }: { lab: Lab }) {
  const update = useSimulationStore((s) => s.updateLab);
  const devices = useSimulationStore((s) => s.devices);
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const mode = useSimulationStore((s) => s.viewMode);
  const { boxes, balls, screens } = useMemo(() => furniture(lab), [lab]);
  const power = estimatePower(devices, indoor, lab);
  const hour = devices.daylightHour ?? 14;
  const currentSun=useSimulationStore(s=>s.previewSun??s.devices.sun);
  const el=MathUtils.degToRad(currentSun?.altitude??40);
  const az=MathUtils.degToRad((currentSun?.azimuth??270)-(devices.windowFacing??270));
  const daylight = currentSun?MathUtils.smoothstep(currentSun.altitude,-6,10):
    MathUtils.smoothstep(hour, 5, 7.5) *
    (1 - MathUtils.smoothstep(hour, 17, 19.5));
  const sun =
    ((currentSun?.flux??devices.solarIrradiance) / 800) *
    (devices.curtainTransmittance +
      ((1 - devices.curtainTransmittance) * devices.curtainOpenness) / 100);
  const label = (i: number, on: boolean) =>
    power.items[i].name +
    (mode === "energy"
      ? " · " + power.items[i].watts + " W"
      : on
        ? ""
        : " off");
  return (
    <group position={[0, -1.9, 0]}>
      <hemisphereLight
        intensity={0.46 + daylight * (0.68 + sun * 0.85)}
        color="#fff4e8"
        groundColor="#acbcd2"
      />
      <directionalLight
        position={[1, 7, 7]}
        intensity={0.48 + lab.lights.filter(Boolean).length * 0.24}
      />
      <directionalLight
        castShadow
        position={[15*Math.cos(el)*Math.cos(az),1.9+15*Math.sin(el),15*Math.cos(el)*Math.sin(az)]}
        intensity={sun * daylight * 4.2 * (currentSun?currentSun.beam/Math.max(1,currentSun.flux):1)}
        color="#ffddb1"
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-far={36}
        shadow-normalBias={0.015}
        shadow-radius={2}
      />
      <mesh position={[0, 3.85, 0]} castShadow raycast={() => {}}>
        <boxGeometry args={[11.2, 0.08, 12.2]} />
        <meshBasicMaterial depthWrite={false} colorWrite={false} />
      </mesh>
      <Batch parts={boxes} />
      <Batch parts={balls} round />
      <Batch parts={screens} bright />
      {windowCenters.map((z) => (
        <group key={z} position={[5.5, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
          <group position={[0, 1.889, -0.025]}>
            <Suspense fallback={null}>
              <CityView width={2.5} height={1.65} />
            </Suspense>
          </group>
          <Curtains bay />
        </group>
      ))}

      <LabPeople lab={lab} />
      {lab.pcs.map((on, i) => {
        const [x, z] = seat(i);
        return (
          <mesh
            key={i}
            position={[x, 1.13, z - 0.125]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 5)
                update((l) => ({ ...l, pcs: replaceAt(l.pcs, i, !l.pcs[i]) }));
            }}
          >
            <boxGeometry args={[0.646, 0.387, 0.046]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        );
      })}
      {[
        [-5.32, -0.3, Math.PI / 2],
        [-5.32, 4.65, Math.PI / 2],
        [5.32, -1.8, -Math.PI / 2],
        [5.32, 1.8, -Math.PI / 2],
      ].map(([x, z, yaw], i) => (
        <group
          key={i}
          position={[x, 2.18, z]}
          rotation={[0, yaw, 0]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 5)
              update((l) => ({
                ...l,
                routers: replaceAt(l.routers, i, !l.routers[i]),
              }));
          }}
        >
          <RoundedBox
            args={[0.56, 0.124, 0.287]}
            radius={0.033}
            smoothness={2}
            castShadow
          >
            <meshStandardMaterial color="#263242" />
          </RoundedBox>
          {[-0.21, 0, 0.21].map((dx) => (
            <group key={dx} position={[dx, 0, 0]}>
              <mesh position={[0, 0.201, -0.067]} rotation={[0, 0, -dx]}>
                <cylinderGeometry args={[0.014, 0.021, 0.33, 8]} />
                <meshStandardMaterial color="#222b35" />
              </mesh>
              <mesh position={[0, 0, 0.145]}>
                <boxGeometry args={[0.048, 0.025, 0.01]} />
                <meshBasicMaterial
                  color={lab.routers[i] ? "#49ffd4" : "#6b717d"}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
          <Badge
            position={[0, 0.52, 0]}
            size={1.06}
            color={lab.routers[i] ? "#49ffd4" : "#aaaeb4"}
            text={
              "Wi-Fi " +
              (i + 1) +
              (lab.routers[i] ? (mode === "energy" ? " · 10 W" : "") : " off")
            }
          />
        </group>
      ))}
      {acs.map(([x, z, angle], i) => {
        const a = lab.acs[i];
        return (
          <group
            key={i}
            position={[x, 3.31, z]}
            rotation={[0, angle, 0]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 5)
                update((l) => ({
                  ...l,
                  acs: replaceAt(l.acs, i, { ...l.acs[i], on: !l.acs[i].on }),
                }));
            }}
          >
            <RoundedBox
              args={[1.43, 0.392, 0.28]}
              radius={0.062}
              smoothness={2}
              castShadow
            >
              <meshStandardMaterial color="#fcfaf5" />
            </RoundedBox>
            <mesh position={[0, -0.118, 0.14]}>
              <boxGeometry args={[1.25, 0.069, 0.02]} />
              <meshStandardMaterial color={a.on ? "#283844" : "#b8b6b4"} />
            </mesh>
            <mesh position={[0.565, 0.01, 0.145]}>
              <boxGeometry args={[0.073, 0.02, 0.01]} />
              <meshBasicMaterial color={a.on ? "#00daeb" : "#838688"} />
            </mesh>
            <Badge
              size={mode === "energy" ? 1.35 : 1.02}
              text={label(i, a.on)}
              position={[0, 0.365, 0]}
              color={a.on ? "#51dafa" : "#afb5be"}
            />
          </group>
        );
      })}
      {fans.map(([x, z], i) => {
        const fan = lab.fans[i];
        return (
          <group
            key={i}
            position={[x, 3.14, z]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta < 5)
                update((l) => ({
                  ...l,
                  fans: replaceAt(l.fans, i, {
                    ...l.fans[i],
                    on: !l.fans[i].on,
                  }),
                }));
            }}
          >
            <mesh position={[0, 0.33, 0]}>
              <cylinderGeometry args={[0.027, 0.027, 0.66, 10]} />
              <meshStandardMaterial color="#22232a" />
            </mesh>
            <Rotor speed={fan.on ? fan.speed : 0} />
            <Badge
              size={mode === "energy" ? 1.35 : 1.02}
              text={label(acs.length + i, fan.on)}
              position={[0, 0.42, 0]}
              color={fan.on ? "#cb93ff" : "#afb5be"}
            />
          </group>
        );
      })}
      {strips.map((x, i) => (
        <group
          key={i}
          position={[x, 3.45, -0.83]}
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta < 5)
              update((l) => ({
                ...l,
                lights: replaceAt(l.lights, i, !l.lights[i]),
              }));
          }}
        >
          <mesh>
            <boxGeometry args={[2.32, 0.084, 0.135]} />
            <meshStandardMaterial color="#8d8b82" />
          </mesh>
          <mesh position={[0, -0.042, 0.015]}>
            <boxGeometry args={[2.29, 0.065, 0.145]} />
            <meshBasicMaterial
              color={lab.lights[i] ? "#fff5dc" : "#92959c"}
              toneMapped={false}
            />
          </mesh>
          {[-0.93, 0.93].map((dx) => (
            <mesh position={[dx, 0.18, 0]} key={dx}>
              <cylinderGeometry args={[0.009, 0.009, 0.36, 6]} />
              <meshStandardMaterial color="#777572" />
            </mesh>
          ))}
          <pointLight
            color="#fff6da"
            position={[0, -0.14, 0]}
            intensity={lab.lights[i] ? 19 : 0}
            distance={8}
          />
          <Badge
            size={mode === "energy" ? 1.35 : 1.02}
            text={label(acs.length + fans.length + i, lab.lights[i])}
            position={[0, 0.31, 0]}
            color={lab.lights[i] ? "#ffcd67" : "#afb5be"}
          />
        </group>
      ))}
      {mode === "thermal" && (
        <>
          <Heat lab={lab} sun={sun} />
          <Streams lab={lab} />
        </>
      )}
    </group>
  );
}
