"use client";

import { estimatePower, heaterPosition } from "@/store/simulation-store";
import { RoundedBox } from "@react-three/drei";

import { useSimulationStore } from "@/providers/simulation-provider";

import { useEffect, useRef } from "react";
import { CanvasTexture, SRGBColorSpace, type SpriteMaterial } from "three";

import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
export function swingDegrees(time: number) {
  return 37.5 + 27.5 * Math.sin((time * Math.PI) / 4);
}
export function useFlapAngle() {
  const { ac, autoSwing, flapAngle } = useSimulationStore((s) => s.devices);
  const value = useRef(ac ? flapAngle : -90);
  useFrame(({ clock, invalidate }, dt) => {
    const goal = ac
      ? autoSwing
        ? swingDegrees(clock.elapsedTime)
        : flapAngle
      : -90;
    const moving = Math.abs(goal - value.current) > 0.04;
    value.current = moving
      ? MathUtils.damp(value.current, goal, 10, Math.min(0.08, dt))
      : goal;
    if (moving || (ac && autoSwing)) invalidate();
  }, -2);
  return value;
}
function Flap() {
  const angle = useFlapAngle();
  const pivot = useRef<Group>(null);
  useFrame(() => {
    if (pivot.current)
      pivot.current.rotation.x = MathUtils.degToRad(angle.current);
  }, -1);
  return (
    <group ref={pivot} position={[0, -0.144, 0.143]}>
      <RoundedBox
        args={[0.94, 0.014, 0.079]}
        radius={0.005}
        smoothness={2}
        position={[0, 0, 0.0395]}
        castShadow
      >
        <meshStandardMaterial color="#eef1f5" roughness={0.36} />
      </RoundedBox>
      <mesh position={[0, 0, 0.079]}>
        <boxGeometry args={[0.922, 0.008, 0.004]} />
        <meshStandardMaterial color="#889aa9" />
      </mesh>
    </group>
  );
}
export function Badge({
  size = 0.72,
  text,
  color = "#96f6ff",
  position = [0, 0.35, 0.12],
}: {
  size?: number;
  text: string;
  color?: string;
  position?: [number, number, number];
}) {
  const ref = useRef<SpriteMaterial>(null);
  useEffect(() => {
    const m = ref.current,
      canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 144;
    const c = canvas.getContext("2d");
    if (!c || !m) return;
    c.fillStyle = "#07151def";
    c.strokeStyle = color;
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(4, 4, 376, 94, 22);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(192, 98);
    c.lineTo(192, 144);
    c.stroke();
    c.textAlign = "center";
    c.font = "600 52px Arial";
    c.fillStyle = color;
    c.fillText(text, 192, 70, 345);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    m.map = texture;
    m.needsUpdate = true;
    return () => {
      m.map = null;
      texture.dispose();
    };
  }, [text, color]);
  return (
    <sprite
      position={position}
      renderOrder={12}
      scale={[size, size * 0.375, 1]}
      raycast={() => {}}
    >
      <spriteMaterial
        ref={ref}
        transparent
        depthWrite={false}
        depthTest={false}
        toneMapped={false}
      />
    </sprite>
  );
}
export default function AirConditioner() {
  const room = useSimulationStore((state) => state.room);

  const devices = useSimulationStore((state) => state.devices);

  const updateDevices = useSimulationStore((state) => state.updateDevices);

  const energy = useSimulationStore((s) => s.viewMode === "energy");
  const positionX = -room.length / 2 + 0.16;
  const positionY = room.height - 0.44;
  const positionZ = room.width * 0.12;

  return (
    <group
      position={[positionX, positionY, positionZ]}
      rotation={[0, Math.PI / 2, 0]}
      onClick={(event) => {
        event.stopPropagation();

        if (event.delta < 5) {
          updateDevices({
            ac: !devices.ac,
          });
        }
      }}
    >
      {/* MAIN BODY */}

      <RoundedBox
        args={[1.05, 0.32, 0.245]}
        radius={0.055}
        smoothness={5}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#ede9df"
          roughness={0.38}
          metalness={0.08}
        />
      </RoundedBox>

      {/* FRONT COVER */}

      <RoundedBox
        args={[1.015, 0.22, 0.055]}
        radius={0.025}
        smoothness={4}
        position={[0, 0.035, 0.115]}
        castShadow
      >
        <meshStandardMaterial
          color="#f5f1e8"
          roughness={0.3}
          metalness={0.04}
        />
      </RoundedBox>

      {/* LOWER VENT */}

      <RoundedBox
        args={[0.93, 0.065, 0.035]}
        radius={0.014}
        position={[0, -0.105, 0.112]}
      >
        <meshStandardMaterial
          color={devices.ac ? "#252a31" : "#b9bdc3"}
          roughness={0.65}
        />
      </RoundedBox>

      {/* INTERNAL AIR FINS */}

      {devices.ac &&
        Array.from({ length: 13 }, (_, index) => (
          <mesh key={index} position={[-0.42 + index * 0.07, -0.105, 0.132]}>
            <boxGeometry args={[0.008, 0.043, 0.015]} />

            <meshStandardMaterial color="#50565f" />
          </mesh>
        ))}

      <Flap />
      <mesh position={[0, 0.105, 0.144]}>
        <boxGeometry args={[0.92, 0.003, 0.002]} />
        <meshStandardMaterial color="#cbc9c1" roughness={0.7} />
      </mesh>
      <mesh position={[0.37, 0.035, 0.146]}>
        <boxGeometry args={[0.115, 0.055, 0.005]} />
        <meshStandardMaterial color="#d9d7cf" roughness={0.4} />
      </mesh>
      {/* STATUS LED */}

      <mesh position={[0.4, 0.035, 0.148]}>
        <sphereGeometry args={[0.009, 12, 12]} />

        <meshBasicMaterial color={devices.ac ? "#22d3ee" : "#787878"} />
      </mesh>

      {/* TEMPERATURE LABEL */}

      {devices.ac && !energy && (
        <Badge text={"AC · " + devices.acTemperature + "°C"} />
      )}
    </group>
  );
}

export function EnergyLabels() {
  const { length, width, height } = useSimulationStore((s) => s.room);
  const devicesPower = useSimulationStore((s) => s.devices);
  const indoor = useSimulationStore((s) => s.environment.indoorTemperature);
  const power = estimatePower(devicesPower, indoor);
  const bedZ = Math.min(width * 0.16, width / 2 - 0.925);
  const tableScale = Math.min(1, (bedZ + width / 2 - 0.95) / 1.04);
  const [hx, , hz] = heaterPosition(length, width);
  const positions: [number, number, number][] = [
    [-length / 2 + 0.28, height - 0.09, width * 0.12],
    [0, height + 0.12, 0],
    [length / 2 - 0.86, 1.58, -width / 2 + 0.54],
    [
      -length / 2 + 0.08 + 0.28 * tableScale,
      1.36 * tableScale,
      bedZ - 0.89 - 0.26 * tableScale,
    ],
    [hx, 0.91, hz],
    [length / 2 - 0.22, height - 0.13, -width / 2 + 0.1],
  ];
  return (
    <group>
      {power.items.map((i, index) => {
        if (index === 2 && (length < 3.4 || width < 3)) return null;
        if (index === 3 && (length < 3.4 || tableScale < 0.5))
          positions[3] = [0, height - 0.68, width * 0.28];
        return (
          <Badge
            key={i.name}
            position={positions[index]}
            color={i.watts ? i.color : "#a1aab5"}
            text={i.name + " " + (i.watts ? i.watts + " W" : "off")}
          />
        );
      })}
    </group>
  );
}
