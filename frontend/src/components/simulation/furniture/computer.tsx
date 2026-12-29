"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  DataTexture,
  LinearFilter,
  RGBAFormat,
  SRGBColorSpace,
  Object3D,
  type InstancedMesh,
} from "three";

import { useSimulationStore } from "@/providers/simulation-provider";

function desktopTexture() {
  const width = 256,
    height = 128,
    bytes = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height;
      const wave = 0.32 + 0.23 * Math.sin(u * 5.4 + v * 3.6);
      const band = Math.exp(-(((v - wave) * 6.0) ** 2));
      const rim = Math.exp(-(((v - wave - 0.1) * 13) ** 2));
      const glow = Math.exp(
        -(((u - 0.66) * 2.5) ** 2) - ((v - 0.55) * 3.4) ** 2,
      );
      const idx = (y * width + x) * 4;
      const bar = v < 0.055;
      bytes[idx] = bar
        ? 13
        : Math.min(255, 9 + 16 * glow + 22 * band + 24 * rim);
      bytes[idx + 1] = bar
        ? 22
        : Math.min(255, 22 + 45 * glow + 72 * band + 80 * rim);
      bytes[idx + 2] = bar
        ? 38
        : Math.min(255, 43 + 88 * glow + 100 * band + 105 * rim);
      bytes[idx + 3] = 255;
    }
  const map = new DataTexture(bytes, width, height, RGBAFormat);
  map.colorSpace = SRGBColorSpace;
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

const keyLayout = Array.from({ length: 5 }, (_, row) =>
  Array.from({ length: 14 }, (_, col) => {
    if (row === 4 && col >= 4 && col <= 9)
      return col === 4
        ? { x: -0.055 + (-6.5 + 6.5) * 0.025, z: 0.079 + row * 0.023, w: 0.14 }
        : null;
    return {
      x: -0.055 + (col - 6.5) * 0.025,
      z: 0.079 + row * 0.023,
      w: 0.021,
    };
  }),
)
  .flat()
  .filter((k): k is { x: number; z: number; w: number } => k !== null);

function KeyboardKeys({ powered }: { powered: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const transform = new Object3D();
    keyLayout.forEach((k, i) => {
      transform.position.set(k.x, 0.821, k.z);
      transform.scale.set(k.w, 0.006, 0.016);
      transform.updateMatrix();
      m.setMatrixAt(i, transform.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, keyLayout.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        color="#45494d"
        roughness={0.75}
        emissive={powered ? "#182a42" : "#000000"}
        emissiveIntensity={0.23}
      />
    </instancedMesh>
  );
}

export default function Computer() {
  const computer = useSimulationStore((state) => state.devices.computer);
  const desktop = useMemo(() => desktopTexture(), []);
  useEffect(() => () => desktop.dispose(), [desktop]);

  return (
    <group>
      {/* MONITOR BASE */}

      <RoundedBox
        args={[0.29, 0.02, 0.18]}
        radius={0.008}
        position={[0, 0.795, -0.17]}
        castShadow
      >
        <meshStandardMaterial
          color="#292c31"
          metalness={0.65}
          roughness={0.35}
        />
      </RoundedBox>

      {/* MONITOR STAND */}

      <mesh position={[0, 0.94, -0.19]} castShadow>
        <boxGeometry args={[0.045, 0.29, 0.045]} />

        <meshStandardMaterial
          color="#34373d"
          metalness={0.65}
          roughness={0.38}
        />
      </mesh>

      {/* MONITOR BODY */}

      <RoundedBox
        args={[0.65, 0.39, 0.045]}
        radius={0.015}
        smoothness={3}
        position={[0, 1.15, -0.17]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#121519"
          roughness={0.4}
          metalness={0.35}
        />
      </RoundedBox>

      {/* SCREEN */}

      <mesh position={[0, 1.155, -0.146]}>
        <planeGeometry args={[0.615, 0.35]} />

        <meshBasicMaterial
          map={computer ? desktop : undefined}
          color={computer ? "#ffffff" : "#080a0d"}
          toneMapped={false}
        />
      </mesh>

      {/* MONITOR POWER INDICATOR */}

      <mesh position={[0.285, 0.967, -0.145]}>
        <sphereGeometry args={[0.004, 8, 8]} />

        <meshBasicMaterial color={computer ? "#4ade80" : "#555555"} />
      </mesh>

      {/* KEYBOARD */}

      <RoundedBox
        args={[0.39, 0.022, 0.135]}
        radius={0.008}
        position={[-0.055, 0.807, 0.125]}
        castShadow
      >
        <meshStandardMaterial color="#15171b" roughness={0.65} />
      </RoundedBox>

      {/* Individually shaped keys, batched into one mesh. */}
      <KeyboardKeys powered={computer} />

      {/* MOUSE */}

      <mesh
        position={[0.26, 0.808, 0.135]}
        scale={[0.034, 0.021, 0.057]}
        castShadow
      >
        <sphereGeometry args={[1, 16, 12]} />

        <meshStandardMaterial color="#24272b" roughness={0.55} />
      </mesh>

      <mesh position={[0.26, 0.828, 0.12]}>
        <boxGeometry args={[0.006, 0.005, 0.02]} />

        <meshStandardMaterial color="#777777" />
      </mesh>

      {/* COMPUTER CABINET */}

      <RoundedBox
        args={[0.22, 0.47, 0.43]}
        radius={0.015}
        smoothness={3}
        position={[0.455, 0.255, -0.025]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#23272e"
          metalness={0.45}
          roughness={0.5}
        />
      </RoundedBox>

      {/* CABINET FRONT PANEL */}

      <mesh position={[0.455, 0.255, 0.192]}>
        <boxGeometry args={[0.19, 0.435, 0.008]} />

        <meshStandardMaterial color="#101318" roughness={0.48} />
      </mesh>

      {/* COOLING FANS */}

      {[0.16, 0.345].map((y) => (
        <group key={y}>
          <mesh position={[0.455, y, 0.2]}>
            <ringGeometry args={[0.057, 0.072, 32]} />

            <meshBasicMaterial color={computer ? "#38bdf8" : "#34383e"} />
          </mesh>

          <mesh position={[0.455, y, 0.199]}>
            <circleGeometry args={[0.055, 24]} />

            <meshStandardMaterial color="#20252b" />
          </mesh>
          <mesh position={[0.455, y, 0.201]}>
            <circleGeometry args={[0.019, 16]} />
            <meshStandardMaterial color="#414950" roughness={0.64} />
          </mesh>
        </group>
      ))}

      {/* SCREEN LIGHT */}

      {computer && (
        <pointLight
          position={[0, 1.12, 0.05]}
          color="#7cbcff"
          intensity={0.16}
          distance={1.2}
          decay={2}
        />
      )}
    </group>
  );
}
