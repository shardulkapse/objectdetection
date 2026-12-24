import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_BASELINE,
  lookingAwayReason,
  medianGaze,
  readGaze,
} from "./gaze.ts";

const thresholds = {
  horizontal: 0.18,
  vertical: 0.22,
  headAngle: 20,
  awayDelay: 1.5,
};
const ASPECT = 0.75;

type Pose = { x?: number; y?: number; lids?: number; yaw?: number; pitch?: number };

/** Unmirrored camera image: landmark 33 is image-left of 133, 362 of 263. */
const face = ({ x = 0.5, y = 0.5, lids = 0.04, yaw = 0, pitch = 0 }: Pose) => {
  const p: { x: number; y: number; z: number }[] = [];
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const top = 0.4 - lids / 2;
  p[33] = { x: 0.3, y: 0.4, z: 0 };
  p[133] = { x: 0.4, y: 0.4, z: 0 };
  p[362] = { x: 0.6, y: 0.4, z: 0 };
  p[263] = { x: 0.7, y: 0.4, z: 0 };
  p[159] = p[386] = { x: 0, y: top, z: 0 };
  p[145] = p[374] = { x: 0, y: top + lids, z: 0 };
  p[468] = { x: 0.3 + 0.1 * x, y: top + lids * y, z: 0 };
  p[473] = { x: 0.6 + 0.1 * x, y: top + lids * y, z: 0 };
  p[234] = { x: 0.5, y: 0.5, z: 0 };
  p[454] = { x: 0.5 + 0.4 * Math.cos(rad(yaw)), y: 0.5, z: 0.4 * Math.sin(rad(yaw)) };
  p[10] = { x: 0.5, y: 0.2, z: 0 };
  p[152] = {
    x: 0.5,
    y: 0.2 + (0.5 * Math.cos(rad(pitch))) / ASPECT,
    z: 0.5 * Math.sin(rad(pitch)),
  };
  return p;
};

const read = (pose: Pose) => readGaze(face(pose), ASPECT);
const reason = (pose: Pose) =>
  lookingAwayReason(read(pose), DEFAULT_BASELINE, thresholds);
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test("both eyes report the same position when they look the same way", () => {
  for (const [x, y] of [[0.5, 0.5], [0.2, 0.7], [0.9, 0.1]]) {
    const gaze = read({ x, y });
    assert.ok(close(gaze.leftX, x) && close(gaze.rightX, x), `x ${x}`);
    assert.ok(close(gaze.leftY, y) && close(gaze.rightY, y), `y ${y}`);
  }
});

test("head angles come out in degrees", () => {
  const gaze = read({ yaw: 30, pitch: -25 });
  assert.ok(close(gaze.yaw, 30), `yaw ${gaze.yaw}`);
  assert.ok(close(gaze.pitch, -25), `pitch ${gaze.pitch}`);
});

test("a centered gaze is fine and a gaze to any side is flagged", () => {
  assert.equal(reason({}), null);
  assert.equal(reason({ x: 0.6, y: 0.4 }), null);
  for (const pose of [{ x: 0.2 }, { x: 0.8 }, { y: 0.2 }, { y: 0.8 }]) {
    assert.equal(reason(pose), "Looking away from screen");
  }
});

test("either eye alone triggers looking away", () => {
  for (const eye of ["leftX", "rightX", "leftY", "rightY"] as const) {
    const gaze = { ...DEFAULT_BASELINE, [eye]: 0.9 };
    assert.ok(lookingAwayReason(gaze, DEFAULT_BASELINE, thresholds), eye);
  }
});

test("a turned head is flagged even with centered eyes", () => {
  assert.equal(reason({ yaw: 15, pitch: 15 }), null);
  for (const pose of [{ yaw: 25 }, { yaw: -25 }, { pitch: 25 }, { pitch: -25 }]) {
    assert.equal(reason(pose), "Head turned away");
  }
});

test("closed eyes are judged against the user's own eye opening", () => {
  assert.ok(reason({ lids: 0.005 }));
  const narrow = read({ lids: 0.012 });
  assert.equal(lookingAwayReason(narrow, narrow, thresholds), null);
});

test("a blink during calibration does not move the baseline", () => {
  const steady = read({ x: 0.4 });
  const blink = read({ x: 0.4, lids: 0.001, y: 1 });
  assert.deepEqual(medianGaze([steady, blink, steady]), steady);
});
