"use client";

import { useSimulationStore } from "@/providers/simulation-provider";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  MathUtils,
  type DirectionalLight,
  type AmbientLight,
  type HemisphereLight,
} from "three";
const dusk = new Color("#809dff"),
  warm = new Color("#ffcc92"),
  skyDay = new Color("#fff4df");
const gold = new Color("#ff893b"),
  noon = new Color("#fff1d8");
const amberNoon = new Color("#fff0dd"),
  dayFill = new Color("#f8f5ef"),
  coolFill = new Color("#c3ddff"),
  warmSky = new Color("#faf7f1");
export default function RoomLighting() {
  const lights = useSimulationStore((state) => state.devices.lights);
  const polished = useSimulationStore((s) => s.viewMode === "3d");

  const {
    solarIrradiance,
    curtainOpenness,
    daylightHour = 14,
    windowFacing = 270,
  } = useSimulationStore((s) => s.devices);
  const sun = useSimulationStore((s) => s.previewSun ?? s.devices.sun);
  const { height, width, length } = useSimulationStore((s) => s.room);
  const direct = useRef<DirectionalLight>(null),
    fill = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null),
    ambient = useRef<AmbientLight>(null);
  const time = useRef(daylightHour);
  const radius = Math.ceil(Math.hypot(width, length, height) / 2) + 1;
  useFrame(({ invalidate }, delta) => {
    const light = direct.current;
    if (!light || !ambient.current || !sky.current || !fill.current) return;
    let moving = false;
    function ease(current: number, target: number) {
      if (Math.abs(current - target) < 0.001) return target;
      moving = true;
      return MathUtils.damp(current, target, 6, Math.min(delta, 0.08));
    }
    if (Math.abs(time.current - daylightHour) > 12) time.current = daylightHour;
    time.current = ease(time.current, daylightHour);
    const h = time.current;
    const elevation = MathUtils.degToRad(
      sun?.altitude ?? 65 * Math.cos(((h - 12.5) * Math.PI) / 12),
    );
    const angle = MathUtils.degToRad((sun?.azimuth ?? 90 + (h - 6.5) * 15) - windowFacing);
    const day = MathUtils.smoothstep(elevation, -0.1, 0.18);
    const high = MathUtils.smoothstep(elevation, 0, 0.85);
    const power = MathUtils.clamp(
      (sun?.beam ?? solarIrradiance * Math.max(0, Math.cos(angle))) / 550,
      0,
      1.3,
    );
    const open = MathUtils.clamp(curtainOpenness / 100, 0, 1);
    const bounce = day * Math.min(1, (sun?.flux ?? solarIrradiance) / 550) * (0.25 + 0.75 * open);
    const horizontal = 12 * Math.cos(elevation);
    light.position.set(
      ease(light.position.x, horizontal * Math.sin(angle)),
      ease(light.position.y, height / 2 + 12 * Math.sin(elevation)),
      ease(light.position.z, -horizontal * Math.cos(angle)),
    );
    sky.current.color
      .copy(warm)
      .lerp(polished ? warmSky : skyDay, high)
      .lerp(dusk, 1 - day);
    light.color.copy(gold).lerp(polished ? amberNoon : noon, high);
    fill.current.color
      .copy(polished ? dayFill : coolFill)
      .lerp(polished ? dusk : coolFill, 1 - day);
    light.intensity = ease(light.intensity, 6.1 * day * power * (0.08 + 0.92 * Math.sqrt(open)));
    ambient.current.intensity = ease(
      ambient.current.intensity,
      polished ? 0.055 + 0.17 * day + 0.3 * bounce : 0.07 + 0.24 * day + 0.49 * bounce,
    );
    sky.current.intensity = ease(
      sky.current.intensity,
      polished ? 0.14 + 0.46 * day + 0.58 * bounce : 0.13 + 0.51 * day + 0.7 * bounce,
    );
    fill.current.intensity = ease(
      fill.current.intensity,
      polished ? 0.17 + 0.44 * day + 0.46 * bounce : 0.14 + 0.52 * day + 0.6 * bounce,
    );
    if (moving) invalidate();
  });
  return (
    <>
      <ambientLight ref={ambient} intensity={0.4} />

      <hemisphereLight ref={sky} color="#fff4df" groundColor={polished ? "#b9b1a5" : "#8b9bad"} />

      <directionalLight
        ref={direct}
        intensity={0}
        castShadow
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-camera-left={-radius}
        shadow-camera-right={radius}
        shadow-camera-top={radius}
        shadow-camera-bottom={-radius}
        shadow-camera-near={0.1}
        shadow-camera-far={30}
        shadow-bias={-0.0003}
        shadow-radius={polished ? 2.5 : 1}
        shadow-normalBias={polished ? 0.014 : 0.009}
      />

      <directionalLight position={[3, 5, 4]} ref={fill} color="#c3ddff" />

      {lights && (
        <pointLight
          position={[0, height - 0.25, 0]}
          intensity={12}
          distance={10}
          decay={2}
          color="#ffdeb0"
        />
      )}
    </>
  );
}
