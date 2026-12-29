"use client";

import { RoundedBox } from "@react-three/drei";

import IndoorPlant from "./indoor-plant";
import { SurfaceDetail } from "../room/bedroom-finishes";

const books = [
  { color: "#745444", height: 0.23 },
  { color: "#354f66", height: 0.27 },
  { color: "#b58d57", height: 0.21 },
  { color: "#53644a", height: 0.25 },
  { color: "#873f35", height: 0.22 },
  { color: "#d4c8ac", height: 0.26 },
];

export default function Bookshelf() {
  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      {/* WOODEN SHELF */}

      <RoundedBox
        args={[0.96, 0.045, 0.23]}
        radius={0.012}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#956743" roughness={0.7} />
      </RoundedBox>

      <SurfaceDetail
        size={[0.94, 0.21]}
        position={[0, 0.023, 0]}
        color="#b3885a"
        finish="wood"
        tile={[1.2, 0.24]}
      />
      {/* METAL SUPPORTS */}

      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, -0.085, -0.085]} castShadow>
          <boxGeometry args={[0.025, 0.17, 0.035]} />

          <meshStandardMaterial color="#25282b" metalness={0.6} />
        </mesh>
      ))}

      {/* BOOKS */}

      {books.map((book, index) => (
        <mesh
          key={book.color}
          position={[-0.37 + index * 0.055, 0.025 + book.height / 2, 0]}
          castShadow
        >
          <boxGeometry args={[0.048, book.height, 0.15]} />

          <meshStandardMaterial color={book.color} roughness={0.9} />
        </mesh>
      ))}

      {/* SMALL PLANT */}

      <group position={[0.28, 0.025, 0]}>
        <IndoorPlant scale={0.23} leafCount={8} />
        {[0, 1, 2].map((vine) => (
          <group key={vine} position={[0.016 + vine * 0.034, 0.01, 0.09]}>
            {Array.from({ length: 4 }, (_, i) => (
              <mesh
                key={i}
                position={[
                  0.024 * Math.sin(i * 1.4 + vine),
                  -0.05 - i * 0.055,
                  0.008 + 0.017 * Math.sin(i * 0.8 + vine),
                ]}
                rotation={[0.4, 0.4 * vine, i % 2 ? -0.76 : 0.72]}
                scale={[0.025, 0.045, 0.013]}
              >
                <sphereGeometry args={[1, 10, 7]} />
                <meshStandardMaterial
                  color={i % 2 ? "#547638" : "#496d35"}
                  roughness={0.62}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
