"use client";

import { useSimulationStore } from "@/providers/simulation-provider";

import IndoorPlant from "../furniture/indoor-plant";
import WallArt from "../furniture/wall-art";
import Bookshelf from "../furniture/bookshelf";
import { ContactShadow } from "../room/bedroom-finishes";

export default function Decorations() {
  const room = useSimulationStore((state) => state.room);

  const { length, width, height } = room;

  return (
    <group>
      {length >= 3.6 && width >= 3.5 && (
        <group
          position={[
            -length / 2 + 0.38,
            0.015,
            -width / 2 + 0.38,
          ]}
        >
          <ContactShadow
            position={[0, -0.001, 0]}
            size={[0.53, 0.53]}
            opacity={0.4}
          />
          <IndoorPlant scale={0.74} />
        </group>
      )}

      {width >= 3.3 && height >= 2.5 && (
        <group position={[-length / 2 + 0.035, 1.72, width / 2 - 0.47]}>
          <WallArt />
        </group>
      )}

      {width >= 3.5 && height >= 2.6 && (
        <group position={[-length / 2 + 0.13, 1.59, -width * 0.19]}>
          <Bookshelf />
        </group>
      )}
    </group>
  );
}
