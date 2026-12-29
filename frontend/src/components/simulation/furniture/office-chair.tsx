"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { PlaneGeometry } from "three";
import { useBedroomFinishes } from "../room/bedroom-finishes";

export default function OfficeChair() {
  const fabric = useBedroomFinishes()?.textile;
  const rearMesh = useMemo(() => {
    const g = new PlaneGeometry(0.4, 0.5, 14, 18);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 0.2,
        y = p.getY(i) / 0.25;
      p.setZ(i, 0.018 * (1 - x * x) * (1 - y * y));
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => rearMesh.dispose(), [rearMesh]);
  return (
    <group>
      {/* FIVE-STAR WHEEL BASE */}

      {Array.from({ length: 5 }, (_, index) => (
        <group key={index} rotation={[0, (index * Math.PI * 2) / 5, 0]}>
          <mesh position={[0, 0.09, 0.145]} castShadow>
            <boxGeometry args={[0.042, 0.038, 0.29]} />

            <meshStandardMaterial
              color="#303338"
              metalness={0.65}
              roughness={0.4}
            />
          </mesh>

          <mesh
            position={[0, 0.05, 0.285]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.042, 0.042, 0.04, 16]} />

            <meshStandardMaterial color="#15171a" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* HYDRAULIC SUPPORT */}

      <mesh position={[0, 0.225, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.29, 20]} />

        <meshStandardMaterial
          color="#565a61"
          metalness={0.75}
          roughness={0.28}
        />
      </mesh>

      {/* SEAT BASE */}

      <RoundedBox
        args={[0.51, 0.075, 0.48]}
        radius={0.035}
        smoothness={4}
        position={[0, 0.385, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#22262b" roughness={0.8} />
      </RoundedBox>

      {/* SEAT CUSHION */}

      <RoundedBox
        args={[0.49, 0.09, 0.46]}
        radius={0.043}
        smoothness={5}
        position={[0, 0.44, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#373a3d"
          roughness={0.96}
          map={fabric}
          bumpMap={fabric}
          bumpScale={0.0007}
        />
      </RoundedBox>

      {/* BACK SUPPORT */}

      <mesh position={[0, 0.64, 0.225]} rotation={[0.1, 0, 0]} castShadow>
        <boxGeometry args={[0.085, 0.5, 0.055]} />

        <meshStandardMaterial color="#202327" metalness={0.35} />
      </mesh>

      {/* BACKREST */}

      <RoundedBox
        args={[0.48, 0.59, 0.075]}
        radius={0.035}
        smoothness={5}
        position={[0, 0.77, 0.235]}
        rotation={[0.12, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#252a31" roughness={0.9} />
      </RoundedBox>

      {/* BACKREST CUSHION */}

      <RoundedBox
        args={[0.405, 0.5, 0.055]}
        radius={0.025}
        smoothness={4}
        position={[0, 0.77, 0.19]}
        rotation={[0.12, 0, 0]}
        castShadow
      >
        <meshStandardMaterial
          color="#41434a"
          roughness={0.96}
          map={fabric}
          bumpMap={fabric}
          bumpScale={0.001}
        />
      </RoundedBox>

      {/* Slightly bowed woven back, with a structural perimeter behind it. */}
      <mesh
        geometry={rearMesh}
        position={[0, 0.77, 0.278]}
        rotation={[0.12, 0, 0]}
        receiveShadow
      >
        <meshStandardMaterial
          color="#444849"
          map={fabric}
          bumpMap={fabric}
          bumpScale={0.0011}
          roughness={0.94}
        />
      </mesh>
      <RoundedBox
        args={[0.29, 0.062, 0.026]}
        radius={0.018}
        smoothness={3}
        position={[0, 0.62, 0.296]}
        rotation={[0.12, 0, 0]}
      >
        <meshStandardMaterial color="#242629" roughness={0.72} />
      </RoundedBox>
      <mesh position={[0.29, 0.38, -0.05]} rotation={[0, 0, -0.23]}>
        <boxGeometry args={[0.1, 0.018, 0.027]} />
        <meshStandardMaterial color="#2a2b2d" roughness={0.48} />
      </mesh>
      {/* ARMRESTS */}

      {[-0.275, 0.275].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.515, 0]} castShadow>
            <boxGeometry args={[0.025, 0.22, 0.04]} />

            <meshStandardMaterial color="#292d33" metalness={0.45} />
          </mesh>

          <RoundedBox
            args={[0.065, 0.04, 0.27]}
            radius={0.018}
            smoothness={3}
            position={[x, 0.63, 0]}
            castShadow
          >
            <meshStandardMaterial color="#1b1e23" roughness={0.85} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}
