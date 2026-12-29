"use client";

import { RoundedBox } from "@react-three/drei";
import { SurfaceDetail, useBedroomFinishes } from "../room/bedroom-finishes";

export default function Rug() {
  const textile = useBedroomFinishes()?.textile;
  return (
    <group>
      <RoundedBox
        args={[2.5, 0.018, 2.05]}
        radius={0.008}
        smoothness={2}
        position={[0, 0.024, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#9c8463" roughness={1} map={textile} />
      </RoundedBox>
      <SurfaceDetail
        size={[2.46, 2.01]}
        position={[0, 0.034, 0]}
        color="#b09a79"
        finish="textile"
        tile={[0.14, 0.14]}
        bump={0.0017}
      />
      <SurfaceDetail
        size={[2.3, 1.85]}
        position={[0, 0.036, 0]}
        color="#c3af8d"
        finish="textile"
        tile={[0.14, 0.14]}
        bump={0.0017}
      />
    </group>
  );
}
