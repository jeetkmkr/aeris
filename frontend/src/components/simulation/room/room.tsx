"use client";

import { heaterWatts, heaterPosition } from "@/store/simulation-store";
import { RoundedBox } from "@react-three/drei";
import Occupants from "../occupants/occupants";
import Decorations from "../environment/decorations";

import AirConditioner, { EnergyLabels } from "../appliances/air-conditioner";
import CeilingFan from "../appliances/ceiling-fan";

import Curtains from "../environment/curtains";

import { useSimulationStore } from "@/providers/simulation-provider";

import Floor from "./floor";
import Walls from "./walls";

import RoomLighting from "../lighting/room-lighting";
import { BedroomFinishes } from "./bedroom-finishes";

import Bedroom from "../furniture/bedroom";
import Workstation from "../furniture/workstation";

export default function Room() {
  const room = useSimulationStore((state) => state.room);

  const mode = useSimulationStore((state) => state.viewMode);

  return (
    <group position={[0, -room.height / 2, 0]}>
      <BedroomFinishes>
        <RoomLighting />

        <Floor length={room.length} width={room.width} mode={mode} />

        <Walls
          length={room.length}
          width={room.width}
          height={room.height}
          mode={mode}
        />

        {room.length >= 3.4 && <Bedroom />}
        <Occupants />

        <Workstation />

        <Curtains />

        <AirConditioner />
        <RoomHeater />
        <RoomRouter />
        {mode === "energy" && <EnergyLabels />}

        <CeilingFan />

        <Decorations />
      </BedroomFinishes>
    </group>
  );
}

function RoomHeater() {
  const room = useSimulationStore((s) => s.room);
  const devices = useSimulationStore((s) => s.devices);
  const update = useSimulationStore((s) => s.updateDevices);
  const watts = useSimulationStore((s) =>
    heaterWatts(s.devices, s.environment.indoorTemperature),
  );
  return (
    <group
      position={heaterPosition(room.length, room.width)}
      rotation={[0, 1.12, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 5) update({ heater: !devices.heater });
      }}
    >
      <RoundedBox
        args={[0.41, 0.048, 0.28]}
        radius={0.022}
        smoothness={2}
        position={[0, 0.024, 0]}
        castShadow
      >
        <meshStandardMaterial color="#262931" />
      </RoundedBox>
      <RoundedBox
        args={[0.365, 0.59, 0.205]}
        radius={0.043}
        smoothness={3}
        position={[0, 0.332, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#e3ded5" roughness={0.48} />
      </RoundedBox>
      <RoundedBox
        args={[0.315, 0.455, 0.033]}
        radius={0.015}
        position={[0, 0.31, 0.097]}
      >
        <meshStandardMaterial
          color="#191a20"
          emissive="#ff4513"
          emissiveIntensity={watts / 4200}
        />
      </RoundedBox>
      {[-0.09, 0, 0.09].map((x) => (
        <mesh key={x} position={[x, 0.308, 0.116]}>
          <boxGeometry args={[0.037, 0.393, 0.004]} />
          <meshBasicMaterial
            color={watts === 1500 ? "#ffb04b" : watts ? "#fc5827" : "#34363b"}
            toneMapped={false}
          />
        </mesh>
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[0, 0.112 + i * 0.03, 0.122]}>
          <boxGeometry args={[0.304, 0.01, 0.012]} />
          <meshStandardMaterial color="#25272a" />
        </mesh>
      ))}
      <mesh position={[0, 0.575, 0.104]}>
        <boxGeometry args={[0.127, 0.034, 0.008]} />
        <meshStandardMaterial color="#13141a" />
      </mesh>
      <mesh position={[0, 0.575, 0.11]}>
        <boxGeometry args={[0.082, 0.009, 0.004]} />
        <meshBasicMaterial
          color={watts ? "#ff8640" : devices.heater ? "#65e4c3" : "#454952"}
        />
      </mesh>
      {[-0.087, 0.087].map((x) => (
        <mesh key={x} position={[x, 0.635, 0]}>
          <cylinderGeometry args={[0.031, 0.034, 0.028, 16]} />
          <meshStandardMaterial color="#31343a" />
        </mesh>
      ))}
      {watts > 0 && (
        <pointLight
          color="#ff6b22"
          intensity={watts / 1500}
          distance={1.35}
          position={[0, 0.29, 0.18]}
        />
      )}
    </group>
  );
}

function RoomRouter() {
  const { length, width, height } = useSimulationStore((s) => s.room);
  const on = useSimulationStore((s) => s.devices.router);
  const update = useSimulationStore((s) => s.updateDevices);
  return (
    <group
      name="Wi-Fi router"
      position={[length / 2 - 0.22, height - 0.46, -width / 2 + 0.065]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 5) update({ router: !on });
      }}
    >
      <RoundedBox
        args={[0.32, 0.115, 0.11]}
        radius={0.018}
        smoothness={2}
        castShadow
      >
        <meshStandardMaterial color="#292e39" />
      </RoundedBox>
      {[-0.125, 0.125].map((x) => (
        <mesh key={x} position={[x, 0.13, 0]} rotation={[0, 0, -x]}>
          <cylinderGeometry args={[0.008, 0.012, 0.18, 8]} />
          <meshStandardMaterial color="#222530" />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.056]}>
        <boxGeometry args={[0.19, 0.013, 0.004]} />
        <meshBasicMaterial
          color={on ? "#49ffd4" : "#60616a"}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
