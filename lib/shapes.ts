export const GRID = 128;
export const COUNT = GRID * GRID;
export const SHAPES = ["portrait", "exam", "scan", "tower", "hostel", "plane"] as const;
export type Shape = (typeof SHAPES)[number];

/** x, y, z, tone (0 dark to 1 bright) */
type Piece = [number, number, number, number];

function randomizer(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function range(from: number, to: number, step: number) {
  const steps = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
}

/** An answer sheet: eight questions, four choices each, one filled in. */
function exam(): Piece[] {
  const out: Piece[] = [];
  const bend = (x: number) => 0.16 * Math.cos(x * 1.3);
  for (const x of range(-1.1, 1.1, 0.031)) for (const y of range(-1.5, 1.5, 0.031)) out.push([x, y, bend(x) - 0.05, 0.2]);
  for (const x of range(-0.9, 0.1, 0.018)) for (const y of [1.24, 1.26, 1.28, 1.3]) out.push([x, y, bend(x) + 0.03, 0.8]);
  const answers = [2, 0, 1, 3, 1, 2, 0, 3];
  answers.forEach((answer, row) => {
    const y = 0.92 - row * 0.32;
    for (const x of range(-0.9, -0.25 + (row % 3) * 0.08, 0.018)) for (const dy of [-0.018, 0, 0.018]) out.push([x, y + dy, bend(x) + 0.03, 0.55]);
    for (let choice = 0; choice < 4; choice++) {
      const cx = 0.16 + choice * 0.25;
      const filled = choice === answer;
      for (const radius of filled ? [0.02, 0.04, 0.06, 0.08, 0.095] : [0.082, 0.095]) {
        const dots = Math.round((radius * Math.PI * 2) / 0.017);
        for (let i = 0; i < dots; i++) {
          const a = (i / dots) * Math.PI * 2;
          const x = cx + Math.cos(a) * radius;
          out.push([x, y + Math.sin(a) * radius, bend(x) + (filled ? 0.09 : 0.03), filled ? 1 : 0.62]);
        }
      }
    }
  });
  return out;
}

/** A site drawn as a globe of connected nodes, for the scanner to sweep. */
function scan(): Piece[] {
  const out: Piece[] = [];
  const R = 1.4;
  const at = (lat: number, lon: number, r: number): [number, number, number] => [r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(lon)];
  const lats = [-1.15, -0.77, -0.38, 0, 0.38, 0.77, 1.15];
  for (const lat of lats) for (const lon of range(0, Math.PI * 2, 0.017 / Math.cos(lat))) out.push([...at(lat, lon, R), 0.4]);
  for (let m = 0; m < 14; m++) for (const lat of range(-Math.PI / 2, Math.PI / 2, 0.017)) out.push([...at(lat, (m / 14) * Math.PI * 2, R), 0.4]);
  for (const lat of lats)
    for (let m = 0; m < 14; m++)
      for (let i = 0; i < 46; i++) {
        const [x, y, z] = at(lat, (m / 14) * Math.PI * 2, R);
        const a = i * 2.39996;
        const h = 1 - (2 * (i + 0.5)) / 46;
        const s = Math.sqrt(1 - h * h) * 0.052;
        out.push([x + Math.cos(a) * s, y + h * 0.052, z + Math.sin(a) * s, 1]);
      }
  for (const x of range(-0.42, 0.42, 0.045)) for (const y of range(-0.42, 0.42, 0.045)) for (const side of [-0.42, 0.42]) out.push([x, y, side, 0.75], [side, x, y, 0.55], [x, side, y, 0.65]);
  return out;
}

/** Twisting stacked slabs, after the architect's own studio model. */
function tower(): Piece[] {
  const out: Piece[] = [];
  const slabs = 24;
  for (let i = 0; i < slabs; i++) {
    const t = i / (slabs - 1);
    const y = -1.5 + t * 3;
    const half = 0.66 + 0.2 * Math.cos(t * Math.PI * 2.1);
    const angle = t * 1.9;
    const put = (x: number, z: number, tone: number) =>
      out.push([x * Math.cos(angle) - z * Math.sin(angle), y, x * Math.sin(angle) + z * Math.cos(angle), tone]);
    for (const a of range(-half, half, 0.019)) {
      put(a, half, 1);
      put(a, -half, 1);
      put(half, a, 0.9);
      put(-half, a, 0.9);
    }
    for (const x of range(-half + 0.06, half - 0.06, 0.075)) for (const z of range(-half + 0.06, half - 0.06, 0.075)) put(x, z, 0.38);
  }
  return out;
}

/** The hostel: five floors, with a lit window for each taken room. */
function hostel(): Piece[] {
  const out: Piece[] = [];
  const random = randomizer(11);
  const wall = (length: number, bays: number, place: (u: number, y: number) => [number, number, number]) => {
    const lit = Array.from({ length: bays * 5 }, () => random() > 0.42);
    for (const u of range(-length / 2, length / 2, 0.038))
      for (const y of range(-1.3, 1.3, 0.038)) {
        const bay = ((u + length / 2) / length) * bays;
        const floor = ((y + 1.3) / 2.6) * 5;
        const fu = bay % 1;
        const fy = floor % 1;
        const glass = fu > 0.24 && fu < 0.76 && fy > 0.26 && fy < 0.8;
        const isLit = lit[Math.min(bays - 1, Math.floor(bay)) + bays * Math.min(4, Math.floor(floor))];
        out.push([...place(u, y), glass ? (isLit ? 1 : 0.06) : 0.36]);
      }
  };
  wall(2.4, 6, (u, y) => [u, y, 0.7]);
  wall(2.4, 6, (u, y) => [u, y, -0.7]);
  wall(1.4, 3, (u, y) => [1.2, y, u]);
  wall(1.4, 3, (u, y) => [-1.2, y, u]);
  for (const x of range(-1.28, 1.28, 0.055)) for (const z of range(-0.78, 0.78, 0.055)) out.push([x, 1.36, z, 0.7]);
  return out;
}

function plane(): Piece[] {
  const out: Piece[] = [];
  type P = [number, number, number];
  const face = (a: P, b: P, c: P, tone: number) => {
    const n = 62;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const u = i / n;
        const v = j / n;
        const w = 1 - u - v;
        out.push([a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v, tone]);
      }
  };
  const nose: P = [1.7, 0.1, 0];
  const keel: P = [-1.15, -0.5, 0];
  for (const side of [1, -1]) {
    face(nose, [-1.4, 0.42, side * 1.15], [-1.25, 0.2, side * 0.14], side > 0 ? 1 : 0.82);
    face(nose, [-1.25, 0.2, side * 0.14], keel, 0.42);
  }
  return out;
}

function fit(pieces: Piece[]): Piece[] {
  const random = randomizer(3);
  return Array.from({ length: COUNT }, (_, i) => {
    if (pieces.length >= COUNT) return pieces[Math.floor((i * pieces.length) / COUNT)];
    if (i < pieces.length) return pieces[i];
    const [x, y, z, tone] = pieces[Math.floor(random() * pieces.length)];
    const nudge = () => (random() - 0.5) * 0.02;
    return [x + nudge(), y + nudge(), z + nudge(), tone];
  });
}

/**
 * Packs every shape into one float array, read by the vertex shader as a texture.
 * Each shape is sorted the same way, so pieces travel in sheets instead of crossing at random.
 */
export function buildShapes(portrait: Int16Array) {
  const face: Piece[] = Array.from({ length: COUNT }, (_, i) => [0, 1, 2, 3].map((k) => portrait[i * 4 + k] / 8192) as Piece);
  const all = [face, exam(), scan(), tower(), hostel(), plane()];
  const data = new Float32Array(COUNT * SHAPES.length * 4);
  all.forEach((pieces, s) => {
    const sorted = fit(pieces).sort((a, b) => a[0] + a[1] * 0.4 - (b[0] + b[1] * 0.4));
    sorted.forEach((piece, i) => data.set(piece, (s * COUNT + i) * 4));
  });
  return data;
}
