"use client";

import { useThree } from "@react-three/fiber";

import { OrbitControls, OrthographicCamera } from "@react-three/drei";

interface CameraProps {
  lab: boolean;
  length: number;
  width: number;
  height: number;
  resetKey: number;
}

export default function RoomCamera({ lab, length, width, height, resetKey }: CameraProps) {
  const size = useThree((state) => state.size);

  const horizontalSpan = (length + width) * 0.707 + 0.4;

  const verticalSpan = height * 0.87 + (length + width) * 0.36 + 0.4;

  const zoom = Math.max(
    1,
    Math.min(
      ((size.width >= 1024
        ? size.width - 2 * Math.max(283, Math.min(390, size.width * 0.23))
        : size.width) *
        0.94) /
        horizontalSpan,
      (size.height * 0.78) / verticalSpan,
    ),
  );

  return (
    <>
      <OrthographicCamera
        key={`camera-${resetKey}`}
        makeDefault
        position={lab ? [1, 14, 15] : [8, 6.5, 8]}
        zoom={zoom}
        near={0.1}
        far={100}
      />

      <OrbitControls
        key={`controls-${resetKey}`}
        makeDefault
        target={[0, 0, 0]}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        enableZoom
        enableRotate
        rotateSpeed={0.65}
        zoomSpeed={0.8}
        minZoom={zoom * 0.5}
        maxZoom={zoom * 3}
        minPolarAngle={0.3}
        maxPolarAngle={Math.PI / 2.05}
        minAzimuthAngle={lab ? -0.98 : 0.05}
        maxAzimuthAngle={lab ? 0.98 : Math.PI / 2 - 0.05}
      />
    </>
  );
}
