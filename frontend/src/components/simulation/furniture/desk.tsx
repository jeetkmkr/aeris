"use client";

import { RoundedBox } from "@react-three/drei";
import { SurfaceDetail, useBedroomFinishes } from "../room/bedroom-finishes";
import IndoorPlant from "./indoor-plant";

export default function Desk() {
  const textile = useBedroomFinishes()?.textile;
  return (
    <group>
      {/* WOODEN TABLETOP */}

      <RoundedBox
        args={[1.45, 0.065, 0.68]}
        radius={0.018}
        smoothness={3}
        position={[0, 0.75, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#a6784e" roughness={0.61} />
      </RoundedBox>

      <SurfaceDetail
        size={[1.42, 0.65]}
        position={[0, 0.783, 0]}
        color="#bc8c5c"
        finish="wood"
        tile={[1.2, 0.24]}
      />
      {/* TABLE EDGE */}

      <mesh position={[0, 0.706, 0]} castShadow>
        <boxGeometry args={[1.41, 0.035, 0.64]} />

        <meshStandardMaterial color="#67462f" roughness={0.8} />
      </mesh>

      {/* METAL LEGS */}

      {[-0.64, 0.64].map((x) =>
        [-0.25, 0.25].map((z) => (
          <mesh
            key={`${x}-${z}`}
            position={[x, 0.36, z]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.045, 0.71, 0.045]} />

            <meshStandardMaterial
              color="#25282b"
              roughness={0.42}
              metalness={0.65}
            />
          </mesh>
        )),
      )}

      {/* SUPPORT BARS */}

      {[-0.64, 0.64].map((x) => (
        <mesh key={x} position={[x, 0.08, 0]} castShadow>
          <boxGeometry args={[0.04, 0.04, 0.54]} />

          <meshStandardMaterial
            color="#25282b"
            metalness={0.6}
            roughness={0.45}
          />
        </mesh>
      ))}

      <mesh position={[0, 0.61, -0.25]} castShadow>
        <boxGeometry args={[1.3, 0.05, 0.04]} />

        <meshStandardMaterial color="#25282b" metalness={0.6} />
      </mesh>

      {/* DESK MAT */}

      <RoundedBox
        args={[0.8, 0.008, 0.32]}
        radius={0.003}
        position={[0, 0.788, 0.12]}
        receiveShadow
      >
        <meshStandardMaterial color="#24272c" roughness={0.95} map={textile} />
      </RoundedBox>

      {/* BOOKS */}

      {["#32465e", "#bf8853", "#52604b"].map((color, index) => (
        <group
          key={color}
          position={[-0.535, 0.803 + index * 0.041, -0.04]}
          rotation={[0, index * 0.08, 0]}
        >
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.035, 0.26]} />

            <meshStandardMaterial color={color} roughness={0.9} />
          </mesh>

          <mesh position={[0, 0, 0.003]}>
            <boxGeometry args={[0.195, 0.024, 0.258]} />

            <meshStandardMaterial color="#e8dfcc" />
          </mesh>
        </group>
      ))}
      {/* Small notebook and desk plant, outside the keyboard and mouse area. */}
      <group position={[0.54, 0.8, 0.18]} rotation={[0, -0.12, 0]}>
        <RoundedBox
          args={[0.2, 0.026, 0.14]}
          radius={0.005}
          smoothness={2}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#a89c86" roughness={0.94} />
        </RoundedBox>
        <mesh position={[0, 0.002, 0.002]}>
          <boxGeometry args={[0.186, 0.017, 0.137]} />
          <meshStandardMaterial color="#f1e5ca" roughness={0.95} />
        </mesh>
        <mesh position={[0.042, 0.017, -0.006]} rotation={[0, 0.18, 0]}>
          <boxGeometry args={[0.114, 0.006, 0.008]} />
          <meshStandardMaterial color="#3a3933" roughness={0.6} />
        </mesh>
      </group>
      <group position={[0.57, 0.785, -0.18]}>
        <IndoorPlant scale={0.14} leafCount={5} />
      </group>
    </group>
  );
}
