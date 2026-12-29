"use client";

import { useSimulationStore } from "@/providers/simulation-provider";

import Bed from "./bed";
import BedsideTable from "./bedside-table";
import Rug from "./rug";
import { ContactShadow } from "../room/bedroom-finishes";

export default function Bedroom() {
  const room = useSimulationStore((state) => state.room);

  const { length, width } = room;

  // Maintain normal furniture dimensions when space permits.
  const scale = Math.min(1, (length - 0.18) / 2.2, (width - 0.18) / 1.7);

  const bedX = -length / 2 + 0.08 + 1.075 * scale;

  const bedZ = Math.min(width * 0.16, width / 2 - 0.825 * scale - 0.1);

  const tableScale = Math.min(
    scale,
    (bedZ + width / 2 - 0.89 * scale - 0.06) / 1.04,
  );
  const tableZ = bedZ - 0.89 * scale - 0.52 * tableScale;

  const showTable = tableScale >= 0.5;

  const showRug = length >= 2.8 && width >= 2.5 && bedZ + 1.025 < width / 2;

  return (
    <group>
      {showRug && (
        <group position={[bedX + 0.2, 0, bedZ]}>
          <Rug />
        </group>
      )}

      <ContactShadow
        position={[bedX, showRug ? 0.038 : 0.014, bedZ]}
        size={[2.26 * scale, 1.8 * scale]}
        opacity={0.5}
      />
      <group position={[bedX, 0.015, bedZ]} scale={scale}>
        <Bed />
      </group>

      {showTable && (
        <ContactShadow
          position={[-length / 2 + 0.08 + 0.28 * tableScale, 0.014, tableZ]}
          size={[0.72 * tableScale, 1.16 * tableScale]}
          opacity={0.34}
        />
      )}
      {showTable && (
        <group
          position={[-length / 2 + 0.08 + 0.28 * tableScale, 0.015, tableZ]}
          scale={tableScale}
        >
          <BedsideTable />
        </group>
      )}
    </group>
  );
}
