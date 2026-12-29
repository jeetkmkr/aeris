"use client";

export default function WallArt() {
  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      {/* OUTER FRAME */}

      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.63, 0.83, 0.045]} />

        <meshStandardMaterial color="#25272b" roughness={0.6} />
      </mesh>

      {/* WHITE MOUNT */}

      <mesh position={[0, 0, 0.025]}>
        <boxGeometry args={[0.575, 0.775, 0.008]} />

        <meshStandardMaterial color="#eee7db" />
      </mesh>

      {/* ART BACKGROUND */}

      <mesh position={[0, 0, 0.031]}>
        <planeGeometry args={[0.49, 0.67]} />

        <meshStandardMaterial color="#c6b49d" />
      </mesh>

      {/* SUN */}

      <mesh position={[0.07, 0.14, 0.034]}>
        <circleGeometry args={[0.095, 32]} />

        <meshStandardMaterial color="#d68c5c" />
      </mesh>

      {/* MOUNTAINS */}

      <mesh position={[-0.07, -0.065, 0.036]}>
        <circleGeometry args={[0.19, 3, Math.PI / 2]} />

        <meshStandardMaterial color="#677168" />
      </mesh>

      <mesh position={[0.075, -0.125, 0.038]}>
        <circleGeometry args={[0.185, 3, Math.PI / 2]} />

        <meshStandardMaterial color="#414e4b" />
      </mesh>

      {/* FOREGROUND */}

      <mesh position={[0, -0.267, 0.04]}>
        <planeGeometry args={[0.49, 0.136]} />

        <meshStandardMaterial color="#303e3c" />
      </mesh>
    </group>
  );
}
