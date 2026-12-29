// Physical dimensions are in metres; this module has no React or WebGL dependencies.
export const OAK_BOARD_WIDTH = 0.18;
export const OAK_BOARD_LENGTH = 1.2;
export const OAK_SEAM = 0.002;
export const FLOOR_TOP = 0.0125;
const EDGE_CUT_MIN = 0.15;
const UV_LONG = 1.2;
const UV_WIDE = 0.24;

export interface OakBoard {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  tone: number;
}

function hash(x: number, y: number, seed: number) {
  let n = Math.imul(x ^ seed, 0x45d9f3b) ^ Math.imul(y + seed, 0x27d4eb2d);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Fixed-width rows, staggered lengths and balanced edge cuts.
// Interior seams are 2 mm, while the exterior edges reach the room boundary.
export function oakBoards(length: number, width: number): OakBoard[] {
  const rows = Math.max(1, Math.ceil(width / OAK_BOARD_WIDTH));
  const edge = rows === 1 ? width : (width - (rows - 2) * OAK_BOARD_WIDTH) / 2;
  const boards: OakBoard[] = [];
  let z = -width / 2;
  for (let row = 0; row < rows; row++) {
    const rowWidth = row === 0 || row === rows - 1 ? edge : OAK_BOARD_WIDTH;
    const nextZ = row === rows - 1 ? width / 2 : z + rowWidth;
    const z0 = z + (row > 0 ? OAK_SEAM / 2 : 0);
    const z1 = nextZ - (row < rows - 1 ? OAK_SEAM / 2 : 0);
    let x = -length / 2;
    let col = 0;
    // Six starting offsets avoid an obviously repetitive joint pattern.
    const offset = [0, 0.43, 0.82, 0.23, 0.66, 0.98][row % 6];
    while (x < length / 2 - 1e-8) {
      const desired = col === 0 ? OAK_BOARD_LENGTH - offset : OAK_BOARD_LENGTH;
      let nextX = Math.min(length / 2, x + desired);
      if (length / 2 - nextX < EDGE_CUT_MIN) nextX = length / 2;
      const x0 = x + (col > 0 ? OAK_SEAM / 2 : 0);
      const x1 = nextX - (nextX < length / 2 ? OAK_SEAM / 2 : 0);
      const u0 = hash(row, col, 11);
      const v0 = hash(row, col, 29);
      const flip = hash(row, col, 71) < 0.5 ? -1 : 1;
      boards.push({
        x0,
        x1,
        z0,
        z1,
        u0,
        u1: u0 + (flip * (x1 - x0)) / UV_LONG,
        v0,
        v1: v0 + (z1 - z0) / UV_WIDE,
        tone: Math.floor(hash(row, col, 43) * 8),
      });
      x = nextX;
      col++;
    }
    z = nextZ;
  }
  return boards;
}

function wrap(n: number, period: number) {
  return ((n % period) + period) % period;
}

function smooth(n: number) {
  return n * n * (3 - 2 * n);
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

// Periodic value noise makes the repeating material fields seamless.
function noise(u: number, v: number, nx: number, ny: number, seed: number) {
  const px = u * nx;
  const py = v * ny;
  const x = Math.floor(px);
  const y = Math.floor(py);
  const a = wrap(x, nx);
  const b = wrap(y, ny);
  const c = wrap(x + 1, nx);
  const d = wrap(y + 1, ny);
  const sx = smooth(px - x);
  const sy = smooth(py - y);
  return mix(
    mix(hash(a, b, seed), hash(c, b, seed), sx),
    mix(hash(a, d, seed), hash(c, d, seed), sx),
    sy,
  );
}

export const OAK_MAP_SIZE = [512, 256] as const;
export const PLASTER_MAP_SIZE = [128, 128] as const;

function grayscale(
  width: number,
  height: number,
  value: (u: number, v: number) => number,
) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const shade = Math.round(
        Math.max(0, Math.min(255, value(x / width, y / height))),
      );
      const i = (y * width + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = shade;
      data[i + 3] = 255;
    }
  return data;
}

// Longer, wider growth bands survive mip filtering in the isometric view;
// finer pores still show when zooming. Board color remains a separate tint.
export function oakTexturePixels() {
  return grayscale(...OAK_MAP_SIZE, (u, v) => {
    const warp =
      (noise(u, v, 3, 7, 87) - 0.5) * 0.063 +
      (noise(u, v, 6, 15, 19) - 0.5) * 0.017;
    const t = v + warp;
    const broad = noise(u, t, 2, 7, 103);
    const growth = noise(u, t, 3, 17, 37);
    const fibers = noise(u, t, 8, 78, 91);
    const pores = noise(u, t, 23, 117, 47);
    const rings = Math.pow(
      0.5 + 0.5 * Math.sin(2 * Math.PI * (t * 21 + growth * 1.4)),
      4,
    );
    return (
      249 +
      (broad - 0.5) * 30 +
      (growth - 0.5) * 42 +
      (fibers - 0.5) * 16 -
      rings * (10 + 20 * growth) -
      Math.max(0, 0.34 - pores) * 24
    );
  });
}

export function plasterTexturePixels() {
  return grayscale(
    ...PLASTER_MAP_SIZE,
    (u, v) =>
      249 +
      (noise(u, v, 5, 5, 13) - 0.5) * 5 +
      (noise(u, v, 27, 27, 31) - 0.5) * 8 +
      (noise(u, v, 64, 64, 97) - 0.5) * 5,
  );
}

// Project identical world-space texture coordinates onto adjoining wall blocks.
export function plasterUv(
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
) {
  const scale = 0.72;
  return [
    Math.abs(nx) > 0.5 ? z / scale : x / scale,
    Math.abs(ny) > 0.5 ? z / scale : y / scale,
  ] as const;
}
