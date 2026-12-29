"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, type Group } from "three";
import { RoundedBox } from "@react-three/drei";

import { useSimulationStore } from "@/providers/simulation-provider";
import { SurfaceDetail, useBedroomFinishes } from "../room/bedroom-finishes";

export default function BedsideTable() {
  const lights = useSimulationStore((state) => state.devices.lights);
  const textile = useBedroomFinishes()?.textile;

  return (
    <group>
      {/* Walnut cabinet with an open record shelf */}
      <RoundedBox
        args={[0.47, 0.51, 1]}
        position={[-0.019, 0.275, 0]}
        radius={0.014}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#805b40" />
      </RoundedBox>
      <group position={[-0.286, 0, -0.26]}>
        <mesh position={[0.503, 0.34, 0]}>
          <boxGeometry args={[0.01, 0.35, 0.45]} />
          <meshStandardMaterial color="#251d1b" />
        </mesh>
        {[-0.234, 0.234].map((z) => (
          <mesh key={z} position={[0.51, 0.34, z]}>
            <boxGeometry args={[0.05, 0.37, 0.022]} />
            <meshStandardMaterial color="#946344" />
          </mesh>
        ))}
        <RoundedBox
          args={[0.034, 0.116, 0.46]}
          position={[0.514, 0.093, 0]}
          radius={0.007}
          smoothness={2}
        >
          <meshStandardMaterial color="#a87851" />
        </RoundedBox>
        <mesh position={[0.54, 0.093, 0]}>
          <boxGeometry args={[0.023, 0.014, 0.12]} />
          <meshStandardMaterial color="#30271f" />
        </mesh>
        <mesh position={[0.53, 0.162, 0]}>
          <boxGeometry args={[0.105, 0.023, 0.49]} />
          <meshStandardMaterial color="#ac7a51" />
        </mesh>
        <group rotation={[0, Math.PI / 2, 0]} position={[0.519, 0.336, 0.05]}>
          {["#41616d", "#e7b565", "#a65043"].map((color, i) => (
            <group
              key={color}
              position={[i * 0.014, i * 0.003, i * 0.01]}
              rotation={[0, 0, 0.032 - i * 0.022]}
            >
              <mesh>
                <boxGeometry args={[0.31, 0.31, 0.009]} />
                <meshStandardMaterial color={color} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.117, 0, 0.014]}>
            <circleGeometry args={[0.149, 48]} />
            <meshStandardMaterial color="#111217" roughness={0.32} />
          </mesh>
          <mesh position={[0.117, 0, 0.016]}>
            <circleGeometry args={[0.044, 24]} />
            <meshBasicMaterial color="#f3c86a" />
          </mesh>
          {[0.09, 0.116, 0.136].map((r) => (
            <mesh key={r} position={[0.117, 0, 0.016]}>
              <ringGeometry args={[r, r + 0.002, 40]} />
              <meshBasicMaterial color="#49484e" />
            </mesh>
          ))}
          <mesh position={[-0.029, 0, 0.032]}>
            <boxGeometry args={[0.262, 0.306, 0.009]} />
            <meshStandardMaterial color="#195261" />
          </mesh>
          <mesh position={[-0.033, 0.015, 0.039]}>
            <circleGeometry args={[0.088, 32]} />
            <meshBasicMaterial color="#ffae62" />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[-0.03, -0.045 - i * 0.018, 0.041]}>
              <boxGeometry args={[0.239, 0.009, 0.002]} />
              <meshBasicMaterial color="#195261" />
            </mesh>
          ))}
        </group>
      </group>
      {[0.15, 0.397].map((y) => (
        <group key={y} position={[0.233, y, 0.255]}>
          <RoundedBox
            args={[0.034, 0.224, 0.475]}
            radius={0.009}
            smoothness={2}
            castShadow
          >
            <meshStandardMaterial color="#996b49" />
          </RoundedBox>
          <mesh position={[0.026, 0, 0]}>
            <boxGeometry args={[0.021, 0.016, 0.134]} />
            <meshStandardMaterial color="#2b2420" />
          </mesh>
        </group>
      ))}
      <Turntable />
      {/* TABLE TOP */}

      <RoundedBox
        args={[0.56, 0.045, 1.04]}
        radius={0.015}
        smoothness={3}
        position={[0, 0.545, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#a47a57" roughness={0.63} />
      </RoundedBox>

      <SurfaceDetail
        size={[0.53, 1.01]}
        position={[0, 0.568, 0]}
        color="#b88b60"
        finish="wood"
        tile={[0.85, 0.24]}
      />
      <group position={[0, 0, 0.26]}>
        {/* LAMP BASE */}

        <mesh position={[0, 0.59, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.11, 0.045, 24]} />

          <meshStandardMaterial
            color="#343434"
            metalness={0.7}
            roughness={0.32}
          />
        </mesh>

        <mesh
          position={[0, 0.66, 0]}
          scale={[0.086, 0.085, 0.086]}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial
            color="#624b39"
            roughness={0.43}
            metalness={0.08}
          />
        </mesh>
        {/* LAMP STEM */}

        <mesh position={[0, 0.735, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.27, 12]} />

          <meshStandardMaterial
            color="#b49868"
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

        {/* LAMP SHADE */}

        <mesh position={[0, 0.91, 0]} castShadow>
          <cylinderGeometry args={[0.105, 0.16, 0.22, 32]} />

          <meshStandardMaterial
            color="#f3e0be"
            map={textile}
            emissive={lights ? "#ffb653" : "#000000"}
            emissiveIntensity={lights ? 1.1 : 0}
            roughness={1}
          />
        </mesh>

        {lights && (
          <pointLight
            position={[0.08, 0.81, 0]}
            intensity={1.85}
            color="#ffbc72"
            distance={2.9}
            decay={2}
          />
        )}
      </group>
    </group>
  );
}

const lidShape = new BoxGeometry(0.432, 0.054, 0.344);
function Turntable() {
  const muted = useSimulationStore((s) => s.musicMuted);
  const vinyl = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const rpm = useRef(0);
  useFrame(({ invalidate }, dt) => {
    if (!vinyl.current || !arm.current) return;
    const speed = muted ? 0 : 100 / 3;
    const angle = muted ? 0 : -0.28;
    const k = 1 - Math.exp(-7 * Math.min(dt, 0.08));
    rpm.current += (speed - rpm.current) * k;
    arm.current.rotation.y += (angle - arm.current.rotation.y) * k;
    vinyl.current.rotation.y -= (rpm.current * Math.PI * dt) / 30;
    if (
      !muted ||
      rpm.current > 0.01 ||
      Math.abs(arm.current.rotation.y - angle) > 0.001
    )
      invalidate();
  });
  return (
    <group position={[0, 0.5675, -0.26]} rotation={[0, Math.PI / 2, 0]}>
      {[-0.17, 0.17].flatMap((x) =>
        [-0.13, 0.13].map((z) => (
          <mesh key={x + ":" + z} position={[x, 0.009, z]}>
            <cylinderGeometry args={[0.023, 0.023, 0.018, 12]} />
            <meshStandardMaterial color="#18191c" />
          </mesh>
        )),
      )}
      <RoundedBox
        args={[0.435, 0.052, 0.36]}
        position={[0, 0.044, 0]}
        radius={0.009}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#303239" roughness={0.4} />
      </RoundedBox>
      <mesh position={[-0.023, 0.078, 0]}>
        <cylinderGeometry args={[0.158, 0.158, 0.016, 56]} />
        <meshStandardMaterial
          color="#d6d9dc"
          metalness={0.28}
          roughness={0.32}
        />
      </mesh>
      <group ref={vinyl} position={[-0.023, 0.089, 0]}>
        <mesh>
          <cylinderGeometry args={[0.154, 0.154, 0.007, 56]} />
          <meshStandardMaterial color="#121316" roughness={0.36} />
        </mesh>
        {[0.073, 0.103, 0.132, 0.147].map((r) => (
          <mesh
            key={r}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.0037, 0]}
          >
            <ringGeometry args={[r, r + 0.0017, 48]} />
            <meshStandardMaterial color="#37383c" />
          </mesh>
        ))}
        <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.043, 32]} />
          <meshStandardMaterial color="#36444b" />
        </mesh>
        <mesh position={[0.018, 0.0046, 0]}>
          <boxGeometry args={[0.024, 0.001, 0.006]} />
          <meshBasicMaterial color="#d0d6d9" />
        </mesh>
        <mesh position={[0, 0.011, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.016, 10]} />
          <meshStandardMaterial color="#e8e8e8" />
        </mesh>
      </group>
      <group position={[0.163, 0.07, -0.105]}>
        <mesh position={[0, 0.018, 0]}>
          <cylinderGeometry args={[0.032, 0.034, 0.036, 20]} />
          <meshStandardMaterial color="#17191b" />
        </mesh>
        <group ref={arm}>
          <mesh position={[0, 0.045, 0.096]}>
            <boxGeometry args={[0.009, 0.009, 0.22]} />
            <meshStandardMaterial color="#dddfe5" metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.045, -0.016]}>
            <boxGeometry args={[0.036, 0.029, 0.051]} />
            <meshStandardMaterial color="#24252b" />
          </mesh>
          <mesh position={[0, 0.035, 0.2]}>
            <boxGeometry args={[0.023, 0.019, 0.041]} />
            <meshStandardMaterial color="#17191d" />
          </mesh>
        </group>
      </group>
      {[-0.16, 0.16].map((x) => (
        <mesh key={x} position={[x, 0.078, -0.166]}>
          <boxGeometry args={[0.047, 0.023, 0.025]} />
          <meshStandardMaterial color="#141619" />
        </mesh>
      ))}
      <group position={[0, 0.081, -0.17]} rotation={[-1.12, 0, 0]}>
        <mesh position={[0, 0.027, 0.172]}>
          <boxGeometry args={[0.432, 0.054, 0.344]} />
          <meshPhongMaterial
            transparent
            depthWrite={false}
            opacity={0.16}
            color="#d5edff"
            shininess={80}
          />
        </mesh>
        <lineSegments position={[0, 0.027, 0.172]}>
          <edgesGeometry args={[lidShape]} />
          <lineBasicMaterial
            color="#c1ced9"
            transparent
            opacity={0.48}
            depthWrite={false}
          />
        </lineSegments>
      </group>
      {[-0.178, 0.087, 0.128, 0.169].map((x) => (
        <mesh
          key={x}
          position={[x, 0.044, 0.181]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.012, 0.012, 0.006, 12]} />
          <meshStandardMaterial color="#14151a" />
        </mesh>
      ))}
      <mesh position={[0.164, 0.073, 0.144]}>
        <boxGeometry args={[0.038, 0.007, 0.013]} />
        <meshBasicMaterial color={muted ? "#161719" : "#42e6cd"} />
      </mesh>
    </group>
  );
}
