"use client";

import { heaterWatts, heaterPosition } from "@/store/simulation-store";
import { useMemo } from "react";
import { Color, MathUtils } from "three";
import { useSimulationStore } from "@/providers/simulation-provider";
import { calculateSolarGain, getWindowDimensions } from "@/utils/solar";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import {
  Vector2,
  Vector3,
  Object3D,
  CatmullRomCurve3,
  type InstancedMesh,
} from "three";

import { useFlapAngle } from "../appliances/air-conditioner";
import type { LineSegments } from "three";
import { OakFloor } from "./room-surfaces";
import { useBedroomFinishes } from "./bedroom-finishes";
const profile = [
  [0, -0.54],
  [0.065, -0.54],
  [0.065, 0.05],
  [0.235, 0.05],
  [0, 0.54],
].map(([x, y]) => new Vector2(x, y));
const up = new Vector3(0, 1, 0);
function flowPaths(
  l: number,
  w: number,
  h: number,
  ac: boolean,
  fan: number,
  heat = 0,
) {
  const paths: {
    points: Vector3[];
    color: Color;
    rate: number;
    count: number;
    phase: number;
  }[] = [];
  function path(
    coords: number[][],
    shade: string,
    speed: number,
    count: number,
    phase: number,
  ) {
    const curve = new CatmullRomCurve3(
      coords.map(([x, y, z]) => new Vector3(x, y, z)),
    );
    paths.push({
      points: curve.getSpacedPoints(100),
      color: new Color(shade),
      rate: speed / curve.getLength(),
      count,
      phase,
    });
  }
  const x = l / 2,
    z = w / 2;
  const outlet = w * 0.12;
  if (ac)
    for (const side of [-1, 0, 1]) {
      const lane = outlet + side * 0.25;
      path(
        [
          [-x + 0.305, h - 0.58, lane],
          [-x + 0.3 * l, h - 0.72, lane + side * 0.07],
          [0.04 * l, h * 0.59, lane + side * 0.075 * w],
          [0.32 * l, h * 0.4, lane + side * 0.095 * w],
        ],
        "#25ddff",
        0.82,
        4,
        0.17 * (side + 1),
      );
    }

  if (heat > 0) {
    const [hx, , hz] = heaterPosition(l, w);
    for (const side of [-1, 0, 1]) {
      const dz = side * 0.115;
      path(
        [
          [hx, 0.64, hz + dz],
          [hx - 0.06, 0.86, hz + dz],
          [hx - 0.12 * l, h * 0.56, hz + dz * 1.6 - 0.08 * w],
          [hx - 0.22 * l, h * 0.78, hz + dz * 2 - 0.18 * w],
          [0, h * 0.86, dz],
        ],
        "#ff6747",
        0.3 + heat / 3500,
        4,
        (side + 1) * 0.24,
      );
    }
  }
  if (fan > 0)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.38;
      const radial = (r: number, y: number, t: number) => [
        Math.cos(a + t) * r * l,
        y,
        Math.sin(a + t) * r * w,
      ];
      path(
        [
          [Math.cos(a) * 0.21, h - 0.52, Math.sin(a) * 0.21],
          radial(0.085, h * 0.61, 0.55),
          radial(0.125, h * 0.4, 1.05),
          radial(0.22, h * 0.31, 1.43),
          radial(0.35, h * 0.28, 1.68),
        ],
        "#cb93ff",
        0.25 + 0.72 * fan,
        3,
        k * 0.22,
      );
    }
  if (ac || fan > 0) {
    const speed = 0.22 + 0.14 * Number(ac) + fan * 0.26;
    // Return air rises at the perimeter and travels back toward the active intake.
    for (const side of [-1, 1]) {
      const edge = side * z * 0.81;
      path(
        [
          [x * 0.56, h * 0.33, edge * 0.7],
          [x * 0.77, h * 0.42, edge],
          [x * 0.72, h * 0.7, edge],
          [x * 0.39, h - 0.26, edge * 0.87],
          [fan ? 0 : -x * 0.42, h - 0.22, edge * 0.47],
          fan
            ? [0, h - 0.23, side * 0.14]
            : [-x + 0.24, h - 0.25, outlet + side * 0.22],
        ],
        "#ffbd45",
        speed,
        5,
        side === 1 ? 0.4 : 0.05,
      );
    }
  }
  return paths;
}

const tailSteps = 10;
const maxArrows = 34;
// Sample a descending jet that gradually levels out above the floor.
function sample(
  out: Vector3,
  points: Vector3[],
  t: number,
  jet: boolean,
  angle: number,
  height: number,
) {
  const p = MathUtils.clamp(t, 0, 1) * 100,
    k = Math.min(99, Math.floor(p));
  out.lerpVectors(points[k], points[k + 1], p - k);
  if (jet) {
    const start = points[0],
      dist = (out.x - start.x) * (1 - (0.44 * (angle - 10)) / 55);
    const drop = height - 0.58 - 0.58;
    out.x = start.x + dist;
    out.y =
      start.y -
      drop *
        (1 -
          Math.exp(
            -(
              dist * Math.tan(MathUtils.degToRad(angle)) +
              0.055 * dist * dist
            ) / drop,
          ));
  }
  return out;
}
function Airflow() {
  const flap = useFlapAngle();
  const lines = useRef<LineSegments>(null);
  const buffers = useMemo(
    () => ({
      positions: new Float32Array(maxArrows * tailSteps * 6),
      colors: new Float32Array(maxArrows * tailSteps * 8),
    }),
    [],
  );

  const { length, width, height } = useSimulationStore((s) => s.room);
  const heat = useSimulationStore((s) =>
    heaterWatts(s.devices, s.environment.indoorTemperature),
  );
  const ac = useSimulationStore((s) => s.devices.ac);
  const fan = useSimulationStore((s) =>
    s.devices.fan ? s.devices.fanSpeed / 5 : 0,
  );
  const paths = useMemo(
    () => flowPaths(length, width, height, ac, fan, heat),
    [length, width, height, ac, fan, heat],
  );
  const mesh = useRef<InstancedMesh>(null);
  const elapsed = useRef(0);
  const scratch = useMemo(
    () => ({
      arrow: new Object3D(),
      dir: new Vector3(),
      prev: new Vector3(),
      next: new Vector3(),
    }),
    [],
  );
  useFrame(({ invalidate }, dt) => {
    const m = mesh.current;
    if (!m || !paths.length) return;
    elapsed.current += Math.min(dt, 0.08);
    const { arrow, dir, prev, next } = scratch;
    const trails = lines.current;
    if (!trails) return;
    const angle = MathUtils.clamp(flap.current, 10, 65);
    let vertex = 0;
    let n = 0;
    const size = MathUtils.clamp(
      Math.hypot(length, width) * 0.026,
      0.105,
      0.22,
    );
    for (const path of paths) {
      for (let i = 0; i < path.count; i++) {
        const t =
          (elapsed.current * path.rate + (i + path.phase) / path.count) % 1;

        const jet = ac && n < 12;
        const fade = Math.min(1, t * 12, (1 - t) * 12);
        sample(arrow.position, path.points, t, jet, angle, height);
        sample(next, path.points, t + 0.004, jet, angle, height);
        sample(prev, path.points, t - 0.004, jet, angle, height);
        arrow.quaternion.setFromUnitVectors(
          up,
          dir.subVectors(next, prev).normalize(),
        );
        arrow.scale.setScalar(size * fade);
        prev.copy(arrow.position);
        for (let j = 0; j < tailSteps; j++) {
          sample(
            next,
            path.points,
            t - ((j + 1) * 0.115) / tailSteps,
            jet,
            angle,
            height,
          );
          for (let end = 0; end < 2; end++) {
            const v = end ? next : prev;
            trails.geometry.attributes.position.setXYZ(vertex, v.x, v.y, v.z);
            trails.geometry.attributes.color.setXYZW(
              vertex,
              path.color.r,
              path.color.g,
              path.color.b,
              0.84 * fade * (1 - (j + end) / tailSteps) ** 1.5,
            );
            vertex++;
          }
          prev.copy(next);
        }

        arrow.updateMatrix();
        m.setMatrixAt(n, arrow.matrix);
        m.setColorAt(n++, path.color);
      }
    }
    trails.geometry.setDrawRange(0, vertex);
    trails.geometry.attributes.position.needsUpdate = true;
    trails.geometry.attributes.color.needsUpdate = true;
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    invalidate();
  });
  if (!paths.length) return null;
  return (
    <>
      <lineSegments
        ref={lines}
        frustumCulled={false}
        raycast={() => {}}
        renderOrder={2}
      >
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[buffers.positions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[buffers.colors, 4]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, 34]}
        frustumCulled={false}
        raycast={() => {}}
        renderOrder={3}
      >
        <latheGeometry args={[profile, 8]} />
        <meshBasicMaterial
          transparent
          opacity={0.94}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
    </>
  );
}

const contourVertex = `
attribute float influence;
varying float level;
varying vec3 tint;
void main(){
 level=influence;
 tint=color;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const contourFragment = `
varying float level;
varying vec3 tint;
void main(){
 float v=level*2.0;
 float delta=fwidth(v);
 float distanceToLine=abs(fract(v+0.5)-0.5);
 float contour=(1.0-smoothstep(0.,max(0.0001,delta*1.15),distanceToLine))*smoothstep(.001,.012,delta);
 gl_FragColor=vec4(mix(tint,vec3(.86,.94,1.),contour*.21),.89);
 #include <colorspace_fragment>
}`;
const palette = ["#2367ef", "#18c5da", "#3a495e", "#ffae41", "#ff523f"].map(
  (c) => new Color(c),
);
const steps = 80;
// Relative source influence only. These weights do not represent temperatures.
function ThermalFloor() {
  const room = useSimulationStore((s) => s.room);
  const devices = useSimulationStore((s) => s.devices);
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const { length, width, height, occupants } = room;
  const {
    ac,
    acTemperature,
    fan,
    fanSpeed,
    lights,
    computer,
    solarIrradiance,
    curtainOpenness,
    curtainTransmittance,
  } = devices;
  const heat = heaterWatts(devices, indoor);
  const { autoSwing, flapAngle } = devices;
  const { colors, levels } = useMemo(() => {
    const [hx, , hz] = heaterPosition(length, width);
    const windowSize = getWindowDimensions(length, height);
    const solar =
      calculateSolarGain(
        solarIrradiance,
        windowSize.area,
        curtainOpenness,
        curtainTransmittance,
      ) / 1600;
    const cool = ac ? MathUtils.clamp((indoor - acTemperature) / 3, 0, 1.4) : 0;
    const mixing = fan ? MathUtils.clamp(fanSpeed / 5, 0, 1) : 0;
    const spread = 1 + mixing * 0.55;
    const desk = computer && length >= 3.4 && width >= 3;
    const background =
      (0.055 * occupants + (lights ? 0.06 : 0)) *
      Math.min(2, 45 / (length * width * height));
    const data = new Float32Array((steps + 1) ** 2 * 3);
    const color = new Color();
    const levels = new Float32Array((steps + 1) ** 2);
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i <= steps; i++) {
        const x = length * (i / steps - 0.5),
          z = width * (j / steps - 0.5);
        const spot = (dx: number, dz: number, rx: number, rz: number) =>
          Math.exp(-((dx / rx) ** 2 + (dz / rz) ** 2) / (spread * spread));
        const sun =
          solar * spot(x, z + width / 2 - 0.42, windowSize.width * 0.6, 1.05);
        const pc = desk
          ? 0.77 * spot(x - length / 2 + 0.86, z + width / 2 - 0.54, 0.62, 0.62)
          : 0;
        const reach = (x + length / 2) / length;
        const jet = spot(
          x +
            length *
              (autoSwing ? 0.095 : 0.01 + (0.26 * (flapAngle - 10)) / 55),
          z - width * 0.12,
          length * (autoSwing ? 0.44 : 0.42 - (0.17 * (flapAngle - 10)) / 55),
          0.31 + reach * width * 0.22,
        );
        const mixed = spot(x, z, length * 0.36, width * 0.37);
        const air = cool * (jet + 0.42 * mixing * mixed);
        const lamp =
          lights && length >= 3.4
            ? 0.28 *
              spot(
                x + length / 2 - 0.36,
                z - Math.min(width * 0.16, width / 2 - 0.925) + 1.15,
                0.42,
                0.42,
              )
            : 0;
        const warmth =
          (heat / 1500) *
          (1.35 * spot(x - hx, z - hz, 0.73, 0.64) +
            0.48 * spot(x - hx + 0.48, z - hz + 0.3, 1.2, 0.92) +
            mixing * 0.31 * mixed);
        const value = MathUtils.clamp(
          2 + 2 * (background + (sun + pc + lamp + warmth - air) / spread),
          0,
          4,
        );
        levels[j * (steps + 1) + i] = value;
        const k = Math.min(3, Math.floor(value));
        color
          .copy(palette[k])
          .lerp(palette[k + 1], value - k)
          .toArray(data, 3 * (j * (steps + 1) + i));
      }
    return { colors: data, levels };
  }, [
    length,
    width,
    height,
    occupants,
    heat,
    autoSwing,
    flapAngle,
    indoor,
    ac,
    acTemperature,
    fan,
    fanSpeed,
    lights,
    computer,
    solarIrradiance,
    curtainOpenness,
    curtainTransmittance,
  ]);
  return (
    <mesh
      position={[0, 0.055, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => {}}
    >
      <planeGeometry args={[length, width, steps, steps]}>
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-influence" args={[levels, 1]} />
      </planeGeometry>
      <shaderMaterial
        vertexColors
        transparent
        depthWrite={false}
        toneMapped={false}
        vertexShader={contourVertex}
        fragmentShader={contourFragment}
      />
    </mesh>
  );
}
interface FloorProps {
  length: number;
  width: number;
  mode: "3d" | "thermal" | "energy";
}

export default function Floor({ length, width, mode }: FloorProps) {
  const finishes = useBedroomFinishes();
  if (!finishes) throw new Error("Floor requires BedroomFinishes");
  const texture = finishes.wood;
  const plankCount = Math.ceil(width / 0.17);
  const plankWidth = width / plankCount;

  return (
    <group>
      {mode === "thermal" && (
        <>
          <ThermalFloor />
          <Airflow />
        </>
      )}
      <mesh position={[0, -0.09, 0]} receiveShadow>
        <boxGeometry args={[length + 0.12, 0.16, width + 0.12]} />

        <meshStandardMaterial
          color={mode === "3d" ? "#302a25" : "#393533"}
          roughness={0.85}
        />
      </mesh>

      {mode === "3d" ? (
        <OakFloor length={length} width={width} texture={texture} />
      ) : (
        Array.from({ length: plankCount }, (_, index) => {
          const positionZ = -width / 2 + plankWidth * index + plankWidth / 2;
          return (
            <mesh key={index} position={[0, 0, positionZ]} receiveShadow>
              <boxGeometry args={[length, 0.025, plankWidth - 0.003]} />
              <meshStandardMaterial
                color={mode === "thermal" ? "#344156" : "#285e54"}
                roughness={0.52}
                metalness={0.02}
              />
            </mesh>
          );
        })
      )}
    </group>
  );
}
