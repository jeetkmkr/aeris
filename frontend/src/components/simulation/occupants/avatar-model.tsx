"use client";

import { Component, type ReactNode, useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import {
  Color,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  type Texture,
} from "three";

import { AVATAR_PATH, AVATAR_JOINTS } from "./avatar-pose";
import { useBedroomFinishes } from "../room/bedroom-finishes";
const garments = new Set(["shirt", "shirt_trim", "denim", "denim_seam", "cap", "cap_seam"]);

export function AvatarAsset({ children }: { children: (model: Group) => ReactNode }) {
  // Local bundled glTF; no CDN, Draco decoder, Meshopt decoder or network asset.
  const { scene } = useGLTF(AVATAR_PATH, false, false);
  const validated = useMemo(() => {
    for (const name of AVATAR_JOINTS) {
      if (!scene.getObjectByName(name)) throw new Error("AERIS avatar missing joint " + name);
    }
    return scene;
  }, [scene]);
  return children(validated);
}

type AvatarColors = readonly [string, string, string];

function cloneResident(
  model: Group,
  id: number,
  [shirt, skin, hair]: AvatarColors,
  textile?: Texture,
) {
  const clone = model.clone(true);
  const personalized = new Map<Material, MeshStandardMaterial>();
  const skinColor = new Color(skin);
  const hairColor = new Color(hair);
  const shirtColor = new Color(shirt);
  const tint = new Map<string, Color>([
    ["shirt", shirtColor],
    ["shirt_trim", shirtColor.clone().multiplyScalar(0.7)],
    ["skin", skinColor],
    ["inner_ear", skinColor.clone().multiplyScalar(0.68)],
    ["lips", skinColor.clone().lerp(new Color("#9b5549"), 0.48)],
    ["hair", hairColor],
    ["eyebrow", hairColor],
    ["beard", hairColor.clone().lerp(skinColor, 0.25)],
  ]);
  const materialFor = (material: Material) => {
    const color = tint.get(material.name);
    const fabric = textile && garments.has(material.name);
    if ((!color && !fabric) || !(material instanceof MeshStandardMaterial)) return material;
    const previous = personalized.get(material);
    if (previous) return previous;
    const next = new MeshPhysicalMaterial();
    MeshStandardMaterial.prototype.copy.call(next, material);
    if (material.name === "skin" || material.name === "inner_ear") {
      next.roughness = 0.58;
      next.clearcoat = 0.075;
      next.clearcoatRoughness = 0.7;
      next.sheen = 0.18;
      next.sheenColor.set("#ffc19b");
    }
    if (material.name === "hair" || material.name === "beard") {
      next.roughness = 0.64;
      next.sheen = 0.28;
      next.sheenColor.copy(hairColor).multiplyScalar(1.6);
    }
    if (color) next.color.copy(color);
    if (fabric) {
      next.map = textile;
      next.bumpMap = textile;
      next.bumpScale = 0.0013;
      next.roughness = 0.88;
      next.sheen = 0.48;
      next.sheenRoughness = 0.8;
      next.sheenColor.copy(next.color).lerp(new Color("#ede4de"), 0.28);
      next.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
          #include <map_fragment>
          float yarn = sin(vMapUv.x*460.0)*sin(vMapUv.y*520.0);
          float fadeYarn = 1.0-smoothstep(0.001,0.009,length(fwidth(vMapUv)));
          diffuseColor.rgb *= 1.0+0.09*yarn*fadeYarn;
        `,
        );
      };
    }
    personalized.set(material, next);
    return next;
  };
  clone.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    // Share immutable buffers and non-personalized PBR materials across all
    // occupants. Only palette-dependent materials are cloned.
    node.material = Array.isArray(node.material)
      ? node.material.map(materialFor)
      : materialFor(node.material);
    node.castShadow = true;
    node.receiveShadow = true;
  });
  const cap = clone.getObjectByName("cap");
  if (cap) cap.visible = id === 0;
  const beard = clone.getObjectByName("beard");
  if (beard) beard.visible = id === 0 || id === 3;
  const phone = clone.getObjectByName("phone");
  if (phone) phone.visible = false;
  return { clone, materials: [...personalized.values()] };
}

export function AvatarPerson({
  model,
  id,
  colors,
}: {
  model: Group;
  id: number;
  colors: AvatarColors;
}) {
  const textile = useBedroomFinishes()?.textile;
  const resident = useMemo(
    () => cloneResident(model, id, colors, textile),
    [model, id, colors, textile],
  );
  useEffect(
    () => () => {
      resident.materials.forEach((material) => material.dispose());
    },
    [resident],
  );
  return (
    <group visible={id === 0}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} raycast={() => {}}>
        <circleGeometry args={[0.195, 24]} />
        <meshBasicMaterial color="#190f09" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      {/* The cache owns shared model resources; never dispose them per clone. */}
      <primitive object={resident.clone} dispose={null} />
    </group>
  );
}

// A corrupt/missing local asset must not disable the rest of the simulator.
// The previous checkpoint's procedural occupants remain the error fallback.
export class AvatarBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
