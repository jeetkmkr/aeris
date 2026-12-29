// Internal R3F context. The lab does not mount this provider.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
  PlaneGeometry,
} from "three";
import { useRoomTexture } from "./room-surfaces";

interface RoomFinishes {
  wood: DataTexture;
  textile: DataTexture;
  shadow: DataTexture;
}
const Finishes = createContext<RoomFinishes | null>(null);

function textileMap() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  // Periodic yarn crossings and irregular thread-core shading.
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const a = Math.sin((x / size) * Math.PI * 32);
      const b = Math.sin((y / size) * Math.PI * 32);
      const weave = a * b;
      const variation =
        Math.sin((x / size) * Math.PI * 6) *
        Math.cos((y / size) * Math.PI * 10);
      const shade = Math.round(241 + weave * 10 + variation * 4);
      const i = 4 * (y * size + x);
      data[i] = data[i + 1] = data[i + 2] = shade;
      data[i + 3] = 255;
    }
  const map = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function shadowMap() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5) / size) * 2 - 1;
      const dy = ((y + 0.5) / size) * 2 - 1;
      const r = Math.sqrt(dx * dx + dy * dy);
      const alpha = Math.max(0, 1 - r * r) ** 2;
      const i = 4 * (y * size + x);
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(alpha * 255);
    }
  const map = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function BedroomFinishes({ children }: { children: ReactNode }) {
  const wood = useRoomTexture("oak");
  const textile = useMemo(() => textileMap(), []);
  const shadow = useMemo(() => shadowMap(), []);
  useEffect(
    () => () => {
      textile.dispose();
      shadow.dispose();
    },
    [textile, shadow],
  );
  const value = useMemo(
    () => ({ wood, textile, shadow }),
    [wood, textile, shadow],
  );
  return <Finishes.Provider value={value}>{children}</Finishes.Provider>;
}

export function useBedroomFinishes() {
  return useContext(Finishes);
}

export function SurfaceDetail({
  size,
  position,
  color,
  finish,
  tile,
  bump = 0.0008,
}: {
  size: [number, number];
  position: [number, number, number];
  color: string;
  finish: "wood" | "textile";
  tile: [number, number];
  bump?: number;
}) {
  const finishes = useBedroomFinishes();
  const [w, h] = size;
  const [tw, th] = tile;
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * w) / tw, (uv.getY(i) * h) / th);
    }
    uv.needsUpdate = true;
    return g;
  }, [w, h, tw, th]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  if (!finishes) return null;
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      geometry={geometry}
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        map={finishes[finish]}
        bumpMap={finishes[finish]}
        bumpScale={bump}
        roughness={finish === "wood" ? 0.64 : 0.97}
      />
    </mesh>
  );
}

export function ContactShadow({
  position,
  size,
  opacity = 0.32,
}: {
  position: [number, number, number];
  size: [number, number];
  opacity?: number;
}) {
  const finishes = useBedroomFinishes();
  if (!finishes) return null;
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => {}}
      renderOrder={1}
    >
      <planeGeometry args={size} />
      <meshBasicMaterial
        color="#35251d"
        map={finishes.shadow}
        transparent
        opacity={opacity}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        toneMapped={false}
      />
    </mesh>
  );
}
