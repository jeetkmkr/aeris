"use client";

import { useRef } from "react";

import { useFrame } from "@react-three/fiber";

import * as THREE from "three";

import { useSimulationStore } from "@/providers/simulation-provider";

const FAN_RPM = [0, 70, 110, 150, 200, 250];
const blade = new THREE.Shape();
blade.moveTo(0.17, -0.038);
blade.quadraticCurveTo(0.34, -0.058, 0.55, -0.055);
blade.quadraticCurveTo(0.66, -0.053, 0.65, 0.014);
blade.quadraticCurveTo(0.645, 0.056, 0.53, 0.055);
blade.quadraticCurveTo(0.32, 0.052, 0.17, 0.025);
blade.closePath();
const bladeOptions = {
  depth: 0.014,
  bevelEnabled: true,
  bevelThickness: 0.003,
  bevelSize: 0.003,
  bevelSegments: 1,
  curveSegments: 6,
};

export default function CeilingFan() {
  const rotor = useRef<THREE.Group>(null);

  const angularVelocity = useRef(0);

  const room = useSimulationStore((state) => state.room);

  const fan = useSimulationStore((state) => state.devices.fan);

  const fanSpeed = useSimulationStore((state) => state.devices.fanSpeed);

  const updateDevices = useSimulationStore((state) => state.updateDevices);

  const rpm = fan ? (FAN_RPM[fanSpeed] ?? 0) : 0;

  const targetVelocity = (rpm * Math.PI * 2) / 60;

  const fanScale = Math.min(1, room.length / 2.2, room.width / 2.2);

  useFrame((state, delta) => {
    if (!rotor.current) return;

    const dt = Math.min(delta, 0.05);

    angularVelocity.current = THREE.MathUtils.damp(
      angularVelocity.current,
      targetVelocity,
      fan ? 2.2 : 1.4,
      dt,
    );

    if (angularVelocity.current < 0.01 && !fan) {
      angularVelocity.current = 0;
      return;
    }

    rotor.current.rotation.y -= angularVelocity.current * dt;

    state.invalidate();
  });

  return (
    <group
      position={[0, room.height - 0.04, 0]}
      scale={fanScale}
      onClick={(event) => {
        event.stopPropagation();

        if (event.delta < 5) {
          updateDevices({
            fan: !fan,
          });
        }
      }}
    >
      {/* CEILING MOUNT */}

      <mesh position={[0, -0.035, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.075, 0.075, 32]} />

        <meshStandardMaterial
          color="#25272b"
          metalness={0.65}
          roughness={0.35}
        />
      </mesh>

      {/* SUSPENSION ROD */}

      <mesh position={[0, -0.19, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.28, 16]} />

        <meshStandardMaterial
          color="#24262a"
          metalness={0.65}
          roughness={0.4}
        />
      </mesh>

      {/* MOTOR HOUSING */}

      <mesh position={[0, -0.345, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.145, 0.105, 40]} />

        <meshStandardMaterial
          color="#23262b"
          metalness={0.55}
          roughness={0.4}
        />
      </mesh>

      {/* MOTOR TRIM */}

      <mesh position={[0, -0.39, 0]}>
        <cylinderGeometry args={[0.148, 0.148, 0.018, 40]} />

        <meshStandardMaterial
          color="#555960"
          metalness={0.75}
          roughness={0.3}
        />
      </mesh>

      {/* ROTATING ASSEMBLY */}

      <group ref={rotor} position={[0, -0.415, 0]}>
        {Array.from({ length: 3 }, (_, index) => (
          <group key={index} rotation={[0, (index * Math.PI * 2) / 3, 0]}>
            {/* BLADE CONNECTOR */}

            <mesh position={[0.145, 0, 0]}>
              <boxGeometry args={[0.12, 0.022, 0.052]} />

              <meshStandardMaterial
                color="#41454b"
                metalness={0.65}
                roughness={0.4}
              />
            </mesh>

            {/* FAN BLADE */}

            <mesh rotation={[Math.PI / 2 + 0.06, 0, 0]} castShadow>
              <extrudeGeometry args={[blade, bladeOptions]} />
              <meshStandardMaterial
                color="#292b2b"
                metalness={0.23}
                roughness={0.57}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}

        {/* CENTRAL ROTOR CAP */}

        <mesh>
          <cylinderGeometry args={[0.105, 0.075, 0.055, 32]} />

          <meshStandardMaterial
            color="#1c1f24"
            metalness={0.55}
            roughness={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}
