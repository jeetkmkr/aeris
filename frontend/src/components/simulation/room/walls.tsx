"use client";

import { useSimulationStore } from "@/providers/simulation-provider";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type ShaderMaterial } from "three";
import { useRef, Suspense, useMemo } from "react";
import { useTexture } from "@react-three/drei";
import { PlaneGeometry, type DataTexture } from "three";
import { PlasterBlock, useRoomTexture } from "./room-surfaces";

export function CityView({ width, height }: { width: number; height: number }) {
  const image = useTexture("/images/aeris-city-frost.webp");
  const night = useTexture("/images/aeris-city-night.webp");
  const hour = useSimulationStore((s) => s.devices.daylightHour ?? 14);
  const sun = useSimulationStore((s) => s.previewSun ?? s.devices.sun);
  const facing = useSimulationStore((s) => s.devices.windowFacing ?? 270);
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      daylightMap: { value: image },
      nightMap: { value: night },
      elevation: { value: 45 },
      west: { value: 0 },
      glare: { value: 0 },
      bearing: { value: 0 },
    }),
    [image, night],
  );
  useFrame(({ invalidate }, dt) => {
    const u = material.current?.uniforms;
    if (!u) return;
    const az = sun?.azimuth ?? 90 + (hour - 6.5) * 15;
    const angle = MathUtils.degToRad(az - facing);
    const values = {
      elevation: sun?.altitude ?? 65 * Math.cos(((hour - 12.5) * Math.PI) / 12),
      west: az >= 180 ? 1 : 0,
      glare: sun ? Math.min(1, sun.beam / 360) : Math.max(0, Math.cos(angle)),
      bearing: Math.sin(angle),
    };
    for (const [key, value] of Object.entries(values)) {
      if (Math.abs(u[key].value - value) < 0.001) {
        u[key].value = value;
        continue;
      }
      u[key].value = MathUtils.damp(u[key].value, value, 9, Math.min(dt, 0.08));
      invalidate();
    }
  });
  const view = useMemo(() => {
    const plane = new PlaneGeometry(width, height);
    const ratio = width / height / (1536 / 1024);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        0.5 + (uv.getX(i) - 0.5) * Math.min(1, ratio),
        0.5 + (uv.getY(i) - 0.5) * Math.min(1, 1 / ratio),
      );
    }
    return plane;
  }, [width, height]);
  return (
    <mesh geometry={view}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        toneMapped={false}
        vertexShader={`
          varying vec2 cityUv;
          void main(){cityUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
        `}
        fragmentShader={`
          uniform sampler2D daylightMap,nightMap;
          uniform float elevation,west,glare,bearing;
          varying vec2 cityUv;
          void main(){
            float day=smoothstep(-7.,8.,elevation);
            float noon=smoothstep(4.,62.,elevation);
            float twilight=1.-smoothstep(0.,22.,abs(elevation));
            vec3 sunrise=mix(vec3(1.08,.61,.40),vec3(1.23,.42,.17),west);
            vec3 tint=mix(sunrise,vec3(.99,1.03,1.08),noon);
            vec3 city=texture2D(daylightMap,cityUv).rgb*tint;
            vec3 night=texture2D(nightMap,cityUv).rgb*vec3(.68,.79,1.);
            vec3 color=mix(night,city,day);
            float haze=smoothstep(.15,.94,cityUv.y);
            color+=twilight*haze*mix(vec3(.10,.05,.13),sunrise*.32,day);
            vec2 delta=(cityUv-vec2(.5+.8*bearing,.58+elevation*.014))*vec2(1.5,1.);
            color+=glare*day*exp(-5.*dot(delta,delta))*mix(sunrise,vec3(1.),noon)*.48;
            gl_FragColor=vec4(color,1.);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

interface WallsProps {
  length: number;
  width: number;
  height: number;
  mode: "3d" | "thermal" | "energy";
}

interface BlockProps {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  plaster?: DataTexture;
  roughness?: number;
}

function Block({ position, size, color, plaster, roughness = 0.85 }: BlockProps) {
  if (plaster) {
    return <PlasterBlock position={position} size={size} color={color} texture={plaster} />;
  }
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />

      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

export default function Walls({ length, width, height, mode }: WallsProps) {
  const thickness = 0.1;
  const plasterTexture = useRoomTexture("plaster");
  const plaster = mode === "3d" ? plasterTexture : undefined;

  const wallColor = mode === "thermal" ? "#8591a1" : mode === "energy" ? "#49746e" : "#ddd6cd";

  const sideColor = mode === "thermal" ? "#778598" : mode === "energy" ? "#385f59" : "#d5cdc3";

  const frameColor = mode === "3d" ? "#38342f" : "#34383c";
  const frameRoughness = mode === "3d" ? 0.58 : 0.85;
  const trimColor = mode === "3d" ? "#e4d9ca" : "#e3ddd3";

  const windowWidth = Math.min(length * 0.58, 2.5);
  const windowHeight = Math.min(height * 0.52, 1.65);

  const windowBottom = height * 0.28;
  const windowTop = windowBottom + windowHeight;

  const windowCenter = windowBottom + windowHeight / 2;

  const sideWidth = (length - windowWidth) / 2;

  const backZ = -width / 2;
  const leftX = -length / 2;

  return (
    <group>
      {/* LEFT WALL */}

      <Block
        position={[leftX - thickness / 2, height / 2, 0]}
        size={[thickness, height, width + thickness]}
        color={sideColor}
        plaster={plaster}
      />

      {/* BACK WALL LEFT SECTION */}

      <Block
        position={[-length / 2 + sideWidth / 2, height / 2, backZ - thickness / 2]}
        size={[sideWidth, height, thickness]}
        color={wallColor}
        plaster={plaster}
      />

      {/* BACK WALL RIGHT SECTION */}

      <Block
        position={[length / 2 - sideWidth / 2, height / 2, backZ - thickness / 2]}
        size={[sideWidth, height, thickness]}
        color={wallColor}
        plaster={plaster}
      />

      {/* WALL BELOW WINDOW */}

      <Block
        position={[0, windowBottom / 2, backZ - thickness / 2]}
        size={[windowWidth, windowBottom, thickness]}
        color={wallColor}
        plaster={plaster}
      />

      {/* WALL ABOVE WINDOW */}

      <Block
        position={[0, windowTop + (height - windowTop) / 2, backZ - thickness / 2]}
        size={[windowWidth, height - windowTop, thickness]}
        color={wallColor}
        plaster={plaster}
      />

      {Array.from({ length: mode === "3d" ? 11 : 8 }, (_, i) => (
        <mesh
          key={i}
          position={[
            0,
            windowTop - 0.04 - i * windowHeight * (mode === "3d" ? 0.041 : 0.04),
            backZ + 0.083,
          ]}
          rotation-x={mode === "3d" ? 0.22 : 0.33}
          castShadow
          receiveShadow
        >
          <boxGeometry
            args={[
              windowWidth + 0.025,
              mode === "3d" ? 0.012 : 0.016,
              mode === "3d" ? 0.049 : 0.063,
            ]}
          />
          <meshStandardMaterial color={mode === "3d" ? "#a47c55" : "#976845"} roughness={0.68} />
        </mesh>
      ))}
      {/* WINDOW GLASS */}

      <mesh position={[0, windowCenter, backZ - 0.04]}>
        <boxGeometry args={[windowWidth, windowHeight, 0.015]} />

        <meshStandardMaterial
          color="#dceef4"
          transparent
          opacity={0.16}
          roughness={0.38}
          metalness={0.02}
          depthWrite={false}
        />
      </mesh>

      <group position={[0, windowCenter, backZ - 0.051]}>
        <Suspense
          fallback={
            <mesh>
              <planeGeometry args={[windowWidth, windowHeight]} />
              <meshBasicMaterial color="#b7d4df" />
            </mesh>
          }
        >
          <CityView width={windowWidth} height={windowHeight} />
        </Suspense>
      </group>
      {/* Invisible ceiling blocks light leaking over the cutaway walls. */}
      <mesh position={[0, height + 0.025, 0]} castShadow raycast={() => {}}>
        <boxGeometry args={[length + 0.2, 0.05, width + 0.2]} />
        <meshStandardMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      <mesh position={[length / 2 + 0.05, height / 2, 0]} castShadow raycast={() => {}}>
        <boxGeometry args={[0.1, height, width + 0.2]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      {/* WINDOW FRAME */}

      {[-1, 1].map((direction) => (
        <group key={direction}>
          <Block
            position={[(windowWidth / 2) * direction, windowCenter, backZ]}
            size={[0.055, windowHeight + 0.06, 0.09]}
            color={frameColor}
            roughness={frameRoughness}
          />

          <Block
            position={[0, windowCenter + (windowHeight / 2) * direction, backZ]}
            size={[windowWidth + 0.06, 0.055, 0.09]}
            color={frameColor}
            roughness={frameRoughness}
          />
        </group>
      ))}

      {/* WINDOW DIVIDER */}

      <Block
        position={[0, windowCenter, backZ]}
        size={[0.04, windowHeight, 0.07]}
        color={frameColor}
        roughness={frameRoughness}
      />

      {/* WINDOW SILL */}

      <Block
        position={[0, windowBottom - 0.055, backZ + 0.06]}
        size={[windowWidth + 0.18, 0.06, 0.22]}
        color={mode === "3d" ? "#d5c6b1" : "#a79d8e"}
      />

      {/* BASEBOARDS */}

      <Block position={[0, 0.07, backZ + 0.02]} size={[length, 0.12, 0.04]} color={trimColor} />

      <Block position={[leftX + 0.02, 0.07, 0]} size={[0.04, 0.12, width]} color={trimColor} />
    </group>
  );
}
