// Internal client-side components, imported by the room’s client entry points.
import { useEffect, useMemo } from "react";
import {
  BoxGeometry,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from "three";
import {
  FLOOR_TOP,
  OAK_MAP_SIZE,
  PLASTER_MAP_SIZE,
  oakBoards,
  oakTexturePixels,
  plasterTexturePixels,
  plasterUv,
} from "./surface-layout";

// Each finish has exactly one reusable, mipmapped texture. No remote assets,
// animation loop, additional dependency or per-plank material allocation.
export function useRoomTexture(surface: "oak" | "plaster") {
  const texture = useMemo(() => {
    const [width, height] = surface === "oak" ? OAK_MAP_SIZE : PLASTER_MAP_SIZE;
    const pixels =
      surface === "oak" ? oakTexturePixels() : plasterTexturePixels();
    const map = new DataTexture(
      pixels,
      width,
      height,
      RGBAFormat,
      UnsignedByteType,
    );
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.magFilter = LinearFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }, [surface]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

// Warm honey oak with restrained board variation, independent of lighting.
const oakTones = [
  "#c18b55",
  "#cb925e",
  "#d1a06a",
  "#c2925d",
  "#ca9c69",
  "#b98550",
  "#d0a270",
  "#c79a67",
].map((hex) => new Color(hex));

export function OakFloor({
  length,
  width,
  texture,
}: {
  length: number;
  width: number;
  texture: DataTexture;
}) {
  const { positions, normals, uvs, colors, indices } = useMemo(() => {
    const boards = oakBoards(length, width);
    const positions = new Float32Array(boards.length * 12);
    const normals = new Float32Array(boards.length * 12);
    const colors = new Float32Array(boards.length * 12);
    const uvs = new Float32Array(boards.length * 8);
    const indices = new Uint16Array(boards.length * 6);
    for (const [i, board] of boards.entries()) {
      const { x0, x1, z0, z1, u0, u1, v0, v1, tone } = board;
      const p = i * 12;
      const vertex = i * 4;
      // Counterclockwise viewed from above; all quads have an upward normal.
      positions.set(
        [
          x0,
          FLOOR_TOP,
          z0,
          x0,
          FLOOR_TOP,
          z1,
          x1,
          FLOOR_TOP,
          z1,
          x1,
          FLOOR_TOP,
          z0,
        ],
        p,
      );
      uvs.set([u0, v0, u0, v1, u1, v1, u1, v0], i * 8);
      for (let c = 0; c < 4; c++) {
        normals.set([0, 1, 0], p + c * 3);
        oakTones[tone].toArray(colors, p + c * 3);
      }
      indices.set(
        [vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3],
        i * 6,
      );
    }
    return { positions, normals, uvs, colors, indices };
  }, [length, width]);

  return (
    <group>
      {/* Dark oak edge/backing below the shallow real-width seams. */}
      <mesh position={[0, -0.0035, 0]} receiveShadow>
        <boxGeometry args={[length, 0.013, width]} />
        <meshStandardMaterial color="#76563a" roughness={0.8} />
      </mesh>
      <mesh name="Natural oak flooring" receiveShadow>
        <bufferGeometry key={length + ":" + width}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
          <bufferAttribute attach="attributes-uv" args={[uvs, 2]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
          <bufferAttribute attach="index" args={[indices, 1]} />
        </bufferGeometry>
        <meshStandardMaterial
          vertexColors
          map={texture}
          bumpMap={texture}
          bumpScale={0.00145}
          roughness={0.62}
          metalness={0}
        />
      </mesh>
    </group>
  );
}

export function PlasterBlock({
  position,
  size,
  color,
  texture,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  texture: DataTexture;
}) {
  const [x, y, z] = position;
  const [sx, sy, sz] = size;
  const geometry = useMemo(() => {
    const box = new BoxGeometry(sx, sy, sz);
    const positions = box.attributes.position;
    const normals = box.attributes.normal;
    const uv = box.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = plasterUv(
        positions.getX(i) + x,
        positions.getY(i) + y,
        positions.getZ(i) + z,
        normals.getX(i),
        normals.getY(i),
      );
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
    return box;
  }, [sx, sy, sz, x, y, z]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh position={position} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={color}
        map={texture}
        bumpMap={texture}
        bumpScale={0.0008}
        roughness={0.93}
        metalness={0}
      />
    </mesh>
  );
}
