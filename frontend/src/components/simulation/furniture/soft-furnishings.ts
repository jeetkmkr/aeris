// Static, deterministic reference-scale furniture meshes in metres.
// No cloth physics, frame-by-frame geometry allocations or third-party models.
import {
  BufferGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  CatmullRomCurve3,
  TubeGeometry,
  Vector3,
} from "three";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const signedPow = (x: number, p: number) => Math.sign(x) * Math.abs(x) ** p;

// Mattress/frame envelope in bed-local world units. Drape starts beyond
// the rounded mattress boundary before it drops, preventing fabric poke-through.
export const BED_ENVELOPE = {
  mattress: { minX: -0.955, maxX: 1.035, halfZ: 0.74, topY: 0.6625 },
  frame: { minX: -1.06, maxX: 1.06, halfZ: 0.775, topY: 0.37 },
} as const;

export function createDrape(kind: "duvet" | "sheet") {
  const duvet = kind === "duvet";
  const nu = duvet ? 60 : 40;
  const nv = 56;
  const positions: number[] = [],
    colors: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const v = (j / nv) * 2 - 1;
    const side = clamp((Math.abs(v) - 0.74) / 0.26);
    const sideAngle = (side * Math.PI) / 2;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const foot = duvet ? clamp((u - 0.82) / 0.18) : 0;
      const footAngle = (foot * Math.PI) / 2;
      const topU = duvet ? Math.min(1, u / 0.82) : u;
      // Low-amplitude, broad fabric creases, quilted channels and irregular hems.
      const ripples =
        Math.sin(v * 10.8 + u * 2.1) + 0.36 * Math.sin(v * 21.2 - u * 4.1);
      const lateral = Math.sin(u * 19 + v * 2.7) + 0.32 * Math.sin(u * 29.7);
      const row = Math.sin(topU * Math.PI * 6 + 0.12 * Math.sin(v * 5)) ** 2;
      const col = Math.cos(v * Math.PI * 3.4 + topU * 0.55) ** 2;
      const puff = row ** 0.75 * col ** 0.75;
      const x = duvet
        ? -0.34 + 1.389 * topU + (0.114 + 0.008 * ripples) * Math.sin(footAngle)
        : -0.88 + 0.595 * u + 0.006 * ripples * smooth(u);
      const zTop = (duvet ? 0.75 : 0.762) * Math.min(1, Math.abs(v) / 0.74);
      // Once the y-coordinate reaches the mattress top, x or z is already
      // outside it. Edge ripples grow only outwards, never through the frame.
      const z =
        Math.sign(v) *
        (zTop +
          (duvet ? 0.102 : 0.116) * Math.sin(sideAngle) +
          0.007 * lateral * Math.sin(sideAngle) ** 2);
      const drop = Math.max(
        (1 - Math.cos(sideAngle)) * (duvet ? 0.365 : 0.245),
        (1 - Math.cos(footAngle)) * 0.365,
      );
      const yTop = duvet
        ? 0.698 + 0.035 * puff
        : 0.681 + 0.082 * smooth(clamp((u - 0.57) / 0.28));
      const y =
        yTop -
        drop +
        0.0038 * ripples +
        0.007 * lateral * side ** 2 +
        0.008 * ripples * foot ** 2;
      positions.push(x, y, z);
      const shade = duvet
        ? 0.9 + 0.1 * puff
        : 0.96 + 0.025 * Math.sin(u * 8 + v * 6);
      colors.push(shade, shade, shade);
      uvs.push(u * (duvet ? 6 : 3), (v + 1) * 3.5);
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i,
          b = a + 1,
          c = a + nu + 1,
          d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}

export function createPillow() {
  const geometry = new SphereGeometry(1, 32, 20);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const wrinkle =
      0.006 * Math.sin(z * 10 + x * 4) * Math.abs(x) ** 1.7 * Math.abs(y);
    pos.setXYZ(
      i,
      0.235 * signedPow(x, 0.54),
      0.094 * signedPow(y, 0.84) + wrinkle,
      0.307 * signedPow(z, 0.55),
    );
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const edge = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return new Vector3(
      0.235 * signedPow(Math.cos(a), 0.54),
      0,
      0.307 * signedPow(Math.sin(a), 0.55),
    );
  });
  const piping = new TubeGeometry(
    new CatmullRomCurve3(edge, true),
    64,
    0.0028,
    5,
    true,
  );
  return { geometry, piping };
}

export function createLeaf() {
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const rows = 14,
    cols = 8;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const width = Math.sin(Math.PI * t) ** 0.85 * 0.098 + 0.0007;
    for (let i = 0; i <= cols; i++) {
      const q = (i / cols) * 2 - 1;
      positions.push(
        q * width,
        (t - 0.5) * 0.43,
        0.045 * Math.sin(Math.PI * t) * (1 - Math.abs(q)) -
          0.047 * t * t +
          0.008 * Math.sin(t * 28) * q * q,
      );
      uv.push(i / cols, t);
      const shade =
        Math.abs(q) < 0.02
          ? 1
          : 0.76 +
            0.18 * (1 - Math.abs(q)) +
            0.04 * Math.sin(t * 31 + Math.abs(q) * 7);
      colors.push(shade, shade, shade);
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i;
        indices.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}
