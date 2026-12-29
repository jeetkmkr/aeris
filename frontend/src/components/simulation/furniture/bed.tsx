"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { DoubleSide } from "three";
import { useBedroomFinishes } from "../room/bedroom-finishes";
import { createDrape, createPillow } from "./soft-furnishings";

export default function Bed() {
  const fabric = useBedroomFinishes()?.textile;
  const duvet = useMemo(() => createDrape("duvet"), []);
  const sheet = useMemo(() => createDrape("sheet"), []);
  const pillow = useMemo(() => createPillow(), []);
  useEffect(
    () => () => {
      duvet.dispose();
      sheet.dispose();
      pillow.geometry.dispose();
      pillow.piping.dispose();
    },
    [duvet, sheet, pillow],
  );
  return (
    <group>
      {/* Original furniture footprint and mattress/seat elevations. */}
      {[-0.86, 0.86].map((x) =>
        [-0.61, 0.61].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.1, z]} castShadow>
            <boxGeometry args={[0.1, 0.18, 0.1]} />
            <meshStandardMaterial color="#4d3525" roughness={0.78} />
          </mesh>
        )),
      )}
      <RoundedBox
        args={[2.12, 0.24, 1.55]}
        radius={0.028}
        smoothness={3}
        position={[0, 0.25, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#795033" roughness={0.63} />
      </RoundedBox>
      <RoundedBox
        args={[0.13, 1.12, 1.65]}
        radius={0.04}
        smoothness={4}
        position={[-1.01, 0.57, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#63442f" roughness={0.76} />
      </RoundedBox>
      {/* Tall upholstered headboard with softly padded stitched channels. */}
      <RoundedBox
        args={[0.075, 0.72, 1.52]}
        radius={0.03}
        smoothness={3}
        position={[-0.925, 0.74, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#624838" roughness={0.9} map={fabric} />
      </RoundedBox>
      {Array.from({ length: 6 }, (_, i) => (
        <RoundedBox
          key={i}
          args={[0.095, 0.66, 0.243]}
          radius={0.042}
          smoothness={4}
          position={[-0.875, 0.754, -0.625 + i * 0.25]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={i % 2 ? "#927a67" : "#8b735f"}
            map={fabric}
            bumpMap={fabric}
            bumpScale={0.00065}
            roughness={0.96}
          />
        </RoundedBox>
      ))}
      <RoundedBox
        args={[1.98, 0.25, 1.47]}
        radius={0.09}
        smoothness={5}
        position={[0.035, 0.49, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#e8decd" map={fabric} roughness={0.97} />
      </RoundedBox>
      <RoundedBox
        args={[1.99, 0.075, 1.48]}
        radius={0.034}
        smoothness={4}
        position={[0.04, 0.625, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f3eee3" map={fabric} roughness={0.97} />
      </RoundedBox>
      {/* Soft pillow shapes with irregular corner wrinkles and piping. */}
      {[-0.35, 0.35].map((z, i) => (
        <group
          key={z}
          position={[-0.62 + i * 0.018, 0.776, z]}
          rotation={[0, i ? -0.055 : 0.032, -0.16 - i * 0.045]}
        >
          <mesh geometry={pillow.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              color={i ? "#e3d9c9" : "#efe6d7"}
              map={fabric}
              bumpMap={fabric}
              bumpScale={0.00065}
              roughness={0.96}
            />
          </mesh>
          <mesh geometry={pillow.piping}>
            <meshStandardMaterial color="#c8b9a7" roughness={0.98} />
          </mesh>
        </group>
      ))}
      {/* Continuous quilt surface, gathered across the mattress and over the foot. */}
      <mesh geometry={duvet} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          color="#283e59"
          map={fabric}
          bumpMap={fabric}
          bumpScale={0.0005}
          roughness={0.97}
          side={DoubleSide}
        />
      </mesh>
      {/* Ivory folded linen, draped over the upper part of the duvet. */}
      <mesh geometry={sheet} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          color="#ece4d4"
          map={fabric}
          bumpMap={fabric}
          bumpScale={0.00045}
          roughness={0.98}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}
