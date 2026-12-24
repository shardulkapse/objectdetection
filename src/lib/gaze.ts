type Point = { x: number; y: number };

/** Iris position within each eye, 0..1 from the image-left corner / top lid. */
export type Iris = {
  leftX: number;
  rightX: number;
  leftY: number;
  rightY: number;
};

export type Thresholds = { horizontal: number; vertical: number };

export const CENTERED_IRIS: Iris = {
  leftX: 0.5,
  rightX: 0.5,
  leftY: 0.5,
  rightY: 0.5,
};

const median = (arr: number[]) => {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

const ratio = (value: number, start: number, end: number) =>
  clamp01((value - start) / (Math.abs(end - start) || 1e-6));

/** Reads iris positions from FaceMesh landmarks (needs refineLandmarks). */
export const readIris = (face: Point[]): Iris => ({
  // Both eyes start at their image-left corner: outer (33) for one, inner (362) for the other.
  leftX: ratio(face[468].x, face[33].x, face[133].x),
  rightX: ratio(face[473].x, face[362].x, face[263].x),
  leftY: ratio(face[468].y, face[159].y, face[145].y),
  rightY: ratio(face[473].y, face[386].y, face[374].y),
});

export const medianIris = (samples: Iris[]): Iris => ({
  leftX: median(samples.map((s) => s.leftX)),
  rightX: median(samples.map((s) => s.rightX)),
  leftY: median(samples.map((s) => s.leftY)),
  rightY: median(samples.map((s) => s.rightY)),
});

export const isLookingAway = (
  iris: Iris,
  baseline: Iris,
  { horizontal, vertical }: Thresholds,
) =>
  Math.abs(iris.leftX - baseline.leftX) > horizontal ||
  Math.abs(iris.rightX - baseline.rightX) > horizontal ||
  Math.abs(iris.leftY - baseline.leftY) > vertical ||
  Math.abs(iris.rightY - baseline.rightY) > vertical;
