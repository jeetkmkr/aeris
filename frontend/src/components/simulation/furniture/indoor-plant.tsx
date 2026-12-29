"use client";

import { useEffect, useMemo, useRef } from "react";
import { createLeaf } from "./soft-furnishings";
import { useFrame } from "@react-three/fiber";
import { useSimulationStore } from "@/providers/simulation-provider";
import * as THREE from "three";

const leafColors = [
  "#315c35",
  "#426d3d",
  "#507d42",
  "#37683b",
  "#608b48",
  "#416c36",
];

interface IndoorPlantProps {
  scale?: number;
  leafCount?: number;
}

export default function IndoorPlant({
  scale = 1,
  leafCount = 12,
}: IndoorPlantProps) {
  const leafGeometry = useMemo(() => createLeaf(), []);
  useEffect(() => () => leafGeometry.dispose(), [leafGeometry]);
  const stems = useRef<THREE.Group>(null);
  const wind = useRef({ strength: 0, phase: 0 });
  const target = useSimulationStore((s) =>
    s.devices.fan ? s.devices.fanSpeed / 5 : 0,
  );
  useFrame((state, delta) => {
    if (!stems.current) return;
    const w = wind.current;
    if (!target && !w.strength) return;
    const dt = Math.min(delta, 0.05);
    w.strength = THREE.MathUtils.damp(
      w.strength,
      target,
      target ? 1.9 : 1.45,
      dt,
    );
    if (!target && w.strength < 0.003) w.strength = 0;
    w.phase += dt * (2.3 + 1.6 * w.strength);
    const t = w.phase + scale * 4;
    const gust = w.strength * (0.76 + 0.24 * Math.sin(0.57 * t));
    stems.current.children.forEach((pivot, i) => {
      const stem = pivot.children[0],
        leaf = stem.children[1];
      const phase = t + i * 0.39;
      const flex = gust * (0.038 + 0.006 * (i % 5));
      stem.rotation.x = flex * (Math.sin(phase) + 0.28 * Math.sin(2.4 * phase));
      stem.rotation.z =
        -(0.18 + (i % 4) * 0.09) + flex * 0.65 * Math.cos(t * 0.82 + i);
      leaf.rotation.x = 0.13 * gust * Math.sin(2.1 * t + i * 1.7);
      leaf.rotation.z = -0.7 + 0.09 * gust * Math.sin(phase * 1.34);
    });
    if (w.strength) state.invalidate();
  });
  return (
    <group scale={scale}>
      {/* CERAMIC POT */}

      <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.21, 0.16, 0.4, 32]} />

        <meshStandardMaterial color="#c8b291" roughness={0.87} />
      </mesh>

      {/* POT RIM */}

      <mesh position={[0, 0.405, 0]} castShadow>
        <cylinderGeometry args={[0.218, 0.218, 0.045, 32]} />

        <meshStandardMaterial color="#e2d4be" roughness={0.8} />
      </mesh>

      {/* SOIL */}

      <mesh position={[0, 0.43, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.015, 24]} />

        <meshStandardMaterial color="#423226" roughness={1} />
      </mesh>

      <group ref={stems}>
        {Array.from({ length: leafCount }, (_, index) => {
          const angle = index * 2.39996;
          const height = 0.47 + (index % 5) * 0.112;
          const lean = 0.18 + (index % 4) * 0.09;

          return (
            <group key={index} position={[0, 0.43, 0]} rotation={[0, angle, 0]}>
              <group rotation={[0, 0, -lean]}>
                <mesh position={[0, height / 2, 0]}>
                  <cylinderGeometry args={[0.005, 0.009, height, 8]} />

                  <meshStandardMaterial color="#416c35" />
                </mesh>

                <mesh
                  position={[0.07, height, 0]}
                  rotation={[0, 0, -0.7]}
                  geometry={leafGeometry}
                  scale={0.91 + (index % 4) * 0.065}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial
                    color={leafColors[index % leafColors.length]}
                    roughness={0.55}
                    vertexColors
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
}
