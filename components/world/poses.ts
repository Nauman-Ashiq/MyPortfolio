import type { Shape } from "@/lib/shapes";

/** x and y are fractions of the visible area, measured from its centre. */
type Place = { x: number; y: number; scale: number };
export type Pose = { shape: Shape; wide: Place; narrow: Place; turn: number; tilt: number; sway: number; size: number };

export const POSES = {
  hero: { shape: "portrait", wide: { x: 0.19, y: 0.005, scale: 1.24 }, narrow: { x: 0, y: 0.17, scale: 0.7 }, turn: -0.12, tilt: 0, sway: 0.1, size: 0.0178 },
  about: { shape: "portrait", wide: { x: -0.24, y: -0.05, scale: 1.5 }, narrow: { x: 0, y: 0.22, scale: 0.66 }, turn: 0.2, tilt: 0.01, sway: 0.08, size: 0.0178 },
  exam: { shape: "exam", wide: { x: 0.23, y: 0, scale: 1.18 }, narrow: { x: 0, y: 0.21, scale: 0.6 }, turn: -0.5, tilt: -0.22, sway: 0.14, size: 0.024 },
  scan: { shape: "scan", wide: { x: 0.23, y: 0, scale: 1.25 }, narrow: { x: 0, y: 0.21, scale: 0.62 }, turn: 0.2, tilt: 0.3, sway: 0.5, size: 0.021 },
  tower: { shape: "tower", wide: { x: 0.23, y: 0, scale: 1.06 }, narrow: { x: 0, y: 0.22, scale: 0.54 }, turn: 0.5, tilt: 0.3, sway: 0.6, size: 0.026 },
  hostel: { shape: "hostel", wide: { x: 0.23, y: -0.02, scale: 1.1 }, narrow: { x: 0, y: 0.22, scale: 0.58 }, turn: -0.65, tilt: 0.26, sway: 0.22, size: 0.039 },
  contact: { shape: "plane", wide: { x: -0.2, y: 0.29, scale: 0.72 }, narrow: { x: 0, y: 0.3, scale: 0.5 }, turn: -0.5, tilt: 0.35, sway: 0.18, size: 0.026 },
} satisfies Record<string, Pose>;

export type PoseName = keyof typeof POSES;
