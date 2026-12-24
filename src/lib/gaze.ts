type Point = { x: number; y: number; z: number };

export type Gaze = {
  /** Iris position within each eye, 0..1 from the image-left corner / top lid. */
  leftX: number;
  rightX: number;
  leftY: number;
  rightY: number;
  /** Eyelid gap relative to eye width, averaged over both eyes. */
  openness: number;
  /** Head rotation in degrees. */
  yaw: number;
  pitch: number;
};

export type Thresholds = {
  horizontal: number;
  vertical: number;
  /** Degrees the head may turn from the baseline. */
  headAngle: number;
  /** Seconds of looking away before it counts. */
  awayDelay: number;
};

/** Used until the user calibrates. */
export const DEFAULT_BASELINE: Gaze = {
  leftX: 0.5,
  rightX: 0.5,
  leftY: 0.5,
  rightY: 0.5,
  openness: 0.25,
  yaw: 0,
  pitch: 0,
};

/** Eyes count as closed below this share of their usual opening. */
const CLOSED_RATIO = 0.4;

const median = (arr: number[]) => {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

const ratio = (value: number, start: number, end: number) =>
  clamp01((value - start) / (Math.abs(end - start) || 1e-6));

const degrees = (radians: number) => (radians * 180) / Math.PI;

/**
 * Reads the gaze from FaceMesh landmarks (needs refineLandmarks).
 * Landmark x and z are relative to the image width but y to its height, so
 * `aspect` (height / width) is needed wherever they are combined.
 */
export const readGaze = (face: Point[], aspect: number): Gaze => {
  const openness = (top: number, bottom: number, a: number, b: number) =>
    (Math.abs(face[bottom].y - face[top].y) * aspect) /
    (Math.abs(face[b].x - face[a].x) || 1e-6);

  const [sideA, sideB] = [face[234], face[454]];
  const [forehead, chin] = [face[10], face[152]];

  return {
    // Both eyes start at their image-left corner: outer (33) for one, inner (362) for the other.
    leftX: ratio(face[468].x, face[33].x, face[133].x),
    rightX: ratio(face[473].x, face[362].x, face[263].x),
    leftY: ratio(face[468].y, face[159].y, face[145].y),
    rightY: ratio(face[473].y, face[386].y, face[374].y),
    openness: (openness(159, 145, 33, 133) + openness(386, 374, 362, 263)) / 2,
    yaw: degrees(Math.atan2(sideB.z - sideA.z, sideB.x - sideA.x)),
    pitch: degrees(
      Math.atan2(chin.z - forehead.z, (chin.y - forehead.y) * aspect),
    ),
  };
};

export const medianGaze = (samples: Gaze[]) =>
  Object.fromEntries(
    (Object.keys(DEFAULT_BASELINE) as (keyof Gaze)[]).map((key) => [
      key,
      median(samples.map((s) => s[key])),
    ]),
  ) as Gaze;

/** Why the user is not looking at the screen, or null if they are. */
export const lookingAwayReason = (
  gaze: Gaze,
  baseline: Gaze,
  { horizontal, vertical, headAngle }: Thresholds,
) => {
  const off = (key: keyof Gaze) => Math.abs(gaze[key] - baseline[key]);

  if (off("yaw") > headAngle || off("pitch") > headAngle) {
    return "Head turned away";
  }
  if (
    // The iris reading is meaningless once the lids close.
    gaze.openness < baseline.openness * CLOSED_RATIO ||
    off("leftX") > horizontal ||
    off("rightX") > horizontal ||
    off("leftY") > vertical ||
    off("rightY") > vertical
  ) {
    return "Looking away from screen";
  }
  return null;
};
