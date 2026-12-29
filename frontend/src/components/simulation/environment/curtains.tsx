"use client";

import { useEffect, useMemo, useRef } from "react";

import { useFrame, useThree } from "@react-three/fiber";

import * as THREE from "three";

import { useSimulationStore } from "@/providers/simulation-provider";

import { getWindowDimensions } from "@/utils/solar";
import { useBedroomFinishes } from "../room/bedroom-finishes";

interface FabricProps {
  side: -1 | 1;
  fullWidth: number;
  height: number;
  openness: number;
  onToggle: () => void;
  bedroom: boolean;
}

function CurtainFabric({
  side,
  fullWidth,
  height,
  openness,
  onToggle,
  bedroom,
}: FabricProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const textile = useBedroomFinishes()?.textile;

  const invalidate = useThree((state) => state.invalidate);

  const target = useSimulationStore((s) =>
    s.devices.fan ? s.devices.fanSpeed / 5 : 0,
  );
  const wind = useRef({ strength: 0, phase: 0 });
  const geometry = useMemo(() => {
    const fabric = new THREE.PlaneGeometry(1, height, 80, 16);

    const positions = fabric.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);

      const normalizedX = x + 0.5;
      const normalizedY = y / height + 0.5;

      const fold =
        Math.sin(normalizedX * Math.PI * (bedroom ? 10 : 16)) *
        (bedroom ? 0.048 : 0.032);

      const fineFold =
        Math.sin(normalizedX * Math.PI * (bedroom ? 20 : 32)) *
        (bedroom ? 0.004 : 0.006);
      const drift = bedroom
        ? Math.sin(normalizedX * Math.PI * 3 + normalizedY * 1.9) * 0.006
        : 0;

      const naturalDrape = 0.85 + (1 - normalizedY) * 0.35;

      positions.setZ(i, (fold + fineFold + drift) * naturalDrape);

      positions.setY(
        i,
        y + Math.sin(normalizedX * Math.PI * 8) * 0.009 * (1 - normalizedY),
      );
    }

    positions.needsUpdate = true;
    if (bedroom) {
      const uv = fabric.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * 6, (uv.getY(i) * height) / 0.17);
      uv.needsUpdate = true;
    }
    fabric.computeVertexNormals();

    // Relative blend shapes bend progressively from the pinned rod to the hem.
    fabric.morphTargetsRelative = true;
    fabric.morphAttributes.position = Array.from({ length: 3 }, (_, k) => {
      const offset = new THREE.BufferAttribute(
        new Float32Array(positions.count * 3),
        3,
      );
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i),
          drop = Math.floor(i / 81) / 16;
        const bend = drop * drop;
        const wave = x * 5 + drop * 2.8;
        const ripple =
          k === 0
            ? Math.sin(wave)
            : k === 1
              ? Math.cos(wave)
              : Math.sin(x * 11 - drop * 4);
        offset.setXYZ(
          i,
          0,
          k === 2 ? 0.005 * bend * (1 + ripple) : 0,
          bend * ripple * (k === 2 ? 0.012 : 0.041),
        );
      }
      return offset;
    });
    return fabric;
  }, [height, bedroom]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  const minimumWidth = bedroom
    ? Math.min(0.4, fullWidth * 0.15)
    : Math.min(0.16, fullWidth * 0.1);

  const targetWidth =
    minimumWidth + (fullWidth / 2 - minimumWidth) * (1 - openness / 100);

  useEffect(() => {
    invalidate();
  }, [targetWidth, invalidate]);

  useFrame((_, delta) => {
    if (!mesh.current) return;

    const current = mesh.current.scale.x;

    const nextWidth = THREE.MathUtils.damp(
      current,
      targetWidth,
      8,
      Math.min(delta, 0.05),
    );

    const moving = Math.abs(nextWidth - targetWidth) > 0.0005;

    const width = moving ? nextWidth : targetWidth;

    mesh.current.scale.x = width;

    mesh.current.position.x = side * (fullWidth / 2 - width / 2);

    const w = wind.current;
    const weights = mesh.current.morphTargetInfluences;
    if (weights && (target || w.strength)) {
      const dt = Math.min(delta, 0.05);
      w.strength = THREE.MathUtils.damp(
        w.strength,
        target,
        target ? 1.65 : 1.35,
        dt,
      );
      if (!target && w.strength < 0.003) w.strength = 0;
      w.phase += dt * (1.9 + 1.45 * w.strength);
      const t = w.phase + side * 0.64;
      const gust =
        w.strength *
        (0.35 + 0.65 * Math.min(1, width / (fullWidth / 2))) *
        (0.82 + 0.18 * Math.sin(t * 0.61));
      weights[0] = gust * Math.cos(t);
      weights[1] = gust * Math.sin(t);
      weights[2] = gust * Math.sin(t * 1.84 + side);
    }
    if (moving || w.strength) {
      invalidate();
    }
  });

  return (
    <mesh
      ref={mesh}
      args={[geometry]}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();

        if (event.delta < 5) {
          onToggle();
        }
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
      }}
    >
      <meshStandardMaterial
        color={bedroom ? "#e2d8c9" : "#b9a99a"}
        map={bedroom ? textile : undefined}
        bumpMap={bedroom ? textile : undefined}
        bumpScale={bedroom ? 0.0008 : 0}
        roughness={1}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export default function Curtains({ bay = false }: { bay?: boolean }) {
  const room = useSimulationStore((state) => state.room);

  const openness = useSimulationStore((state) => state.devices.curtainOpenness);

  const updateDevices = useSimulationStore((state) => state.updateDevices);

  const windowSize = getWindowDimensions(room.length, room.height);

  const windowBottom = room.height * 0.28;

  const windowTop = windowBottom + windowSize.height;

  const rodY = Math.min(room.height - 0.08, windowTop + 0.14);

  const curtainWidth = Math.min(
    room.length - 0.2,
    windowSize.width + (bay ? 0.42 : 0.56),
  );

  const curtainBottom = bay ? Math.max(0.15, windowBottom - 0.22) : 0.055;

  const curtainHeight = rodY - curtainBottom;

  const curtainZ = bay ? 0.16 : -room.width / 2 + 0.205;

  function toggleCurtains() {
    updateDevices({
      curtainOpenness: openness >= 50 ? 0 : 100,
      curtainAutoMode: false,
    });
  }

  return (
    <group>
      {/* CURTAIN ROD */}

      <mesh
        position={[0, rodY, curtainZ]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.018, 0.018, curtainWidth + 0.12, 16]} />

        <meshStandardMaterial
          color="#303236"
          roughness={0.4}
          metalness={0.75}
        />
      </mesh>

      {/* ROD END CAPS */}

      {[-1, 1].map((direction) => (
        <mesh
          key={direction}
          position={[direction * (curtainWidth / 2 + 0.06), rodY, curtainZ]}
          castShadow
        >
          <sphereGeometry args={[0.035, 16, 12]} />

          <meshStandardMaterial
            color="#34363a"
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* ANIMATED FABRIC */}

      <group position={[0, curtainBottom + curtainHeight / 2, curtainZ]}>
        <CurtainFabric
          side={-1}
          fullWidth={curtainWidth}
          height={curtainHeight}
          openness={openness}
          onToggle={toggleCurtains}
          bedroom={!bay}
        />

        <CurtainFabric
          side={1}
          fullWidth={curtainWidth}
          height={curtainHeight}
          openness={openness}
          onToggle={toggleCurtains}
          bedroom={!bay}
        />
      </group>
    </group>
  );
}
