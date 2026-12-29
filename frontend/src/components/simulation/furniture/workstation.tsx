"use client";

import { useSimulationStore } from "@/providers/simulation-provider";

import Desk from "./desk";
import Computer from "./computer";
import OfficeChair from "./office-chair";
import { ContactShadow } from "../room/bedroom-finishes";

export default function Workstation() {
  const room = useSimulationStore((state) => state.room);

  const { length, width } = room;

  // Avoid overlapping the bedroom in very small layouts.
  if (length < 3.4 || width < 3) {
    return null;
  }

  const deskX = length / 2 - 0.86;
  const deskZ = -width / 2 + 0.54;

  return (
    <group position={[deskX, 0.015, deskZ]}>
      <ContactShadow
        position={[0, -0.001, 0]}
        size={[1.65, 0.85]}
        opacity={0.33}
      />
      <ContactShadow
        position={[-0.09, -0.001, 0.82]}
        size={[0.83, 0.83]}
        opacity={0.3}
      />
      <Desk />

      <Computer />

      <group position={[-0.09, 0, 0.82]} rotation={[0, -0.14, 0]}>
        <OfficeChair />
      </group>
    </group>
  );
}
