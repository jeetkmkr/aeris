"use client";

import { PCFShadowMap } from "three";
import { Canvas } from "@react-three/fiber";

import { useSimulationStore } from "@/providers/simulation-provider";

import LabScene from "./lab-scene";
import Room from "./room/room";
import RoomCamera from "./camera/room-camera";

interface SceneProps {
  resetKey: number;
}

export default function Scene({ resetKey }: SceneProps) {
  const lab = useSimulationStore((s) => s.lab);
  const room = useSimulationStore((state) => state.room);

  return (
    <Canvas
      orthographic
      shadows={{ type: PCFShadowMap }}
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{
        position: [8, 6.5, 8],
        zoom: 90,
        near: 0.1,
        far: 100,
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
      fallback={
        <div className="flex h-full items-center justify-center text-zinc-400">
          WebGL is unavailable in this browser.
        </div>
      }
    >
      <RoomCamera
        key={lab ? "lab" : "room"}
        lab={!!lab}
        length={room.length}
        width={room.width}
        height={room.height}
        resetKey={resetKey}
      />

      {lab ? <LabScene lab={lab} /> : <Room />}
    </Canvas>
  );
}
