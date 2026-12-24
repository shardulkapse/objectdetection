import assert from "node:assert/strict";
import { test } from "node:test";
import { CENTERED_IRIS, isLookingAway, medianIris, readIris } from "./gaze.ts";

const thresholds = { horizontal: 0.18, vertical: 0.22 };

/** Unmirrored camera image: landmark 33 is image-left of 133, 362 of 263. */
const face = (x: number, y: number) => {
  const points: { x: number; y: number }[] = [];
  points[33] = { x: 0.3, y: 0.4 };
  points[133] = { x: 0.4, y: 0.4 };
  points[362] = { x: 0.6, y: 0.4 };
  points[263] = { x: 0.7, y: 0.4 };
  points[159] = points[386] = { x: 0, y: 0.38 };
  points[145] = points[374] = { x: 0, y: 0.42 };
  points[468] = { x: 0.3 + 0.1 * x, y: 0.38 + 0.04 * y };
  points[473] = { x: 0.6 + 0.1 * x, y: 0.38 + 0.04 * y };
  return points;
};

const assertIris = (x: number, y: number) => {
  const iris = readIris(face(x, y));
  for (const [key, value] of Object.entries(iris)) {
    const expected = key.endsWith("X") ? x : y;
    assert.ok(Math.abs(value - expected) < 1e-9, `${key} was ${value}`);
  }
};

test("both eyes report the same position when they look the same way", () => {
  assertIris(0.5, 0.5);
  assertIris(0.2, 0.7);
  assertIris(0.9, 0.1);
});

test("a centered gaze is fine and a gaze to any side is flagged", () => {
  const away = (x: number, y: number) =>
    isLookingAway(readIris(face(x, y)), CENTERED_IRIS, thresholds);

  assert.equal(away(0.5, 0.5), false);
  assert.equal(away(0.6, 0.4), false);
  assert.equal(away(0.2, 0.5), true);
  assert.equal(away(0.8, 0.5), true);
  assert.equal(away(0.5, 0.2), true);
  assert.equal(away(0.5, 0.8), true);
});

test("either eye alone triggers looking away", () => {
  for (const eye of ["leftX", "rightX", "leftY", "rightY"] as const) {
    const iris = { ...CENTERED_IRIS, [eye]: 0.9 };
    assert.equal(isLookingAway(iris, CENTERED_IRIS, thresholds), true, eye);
  }
});

test("the calibration baseline ignores an outlier sample", () => {
  const steady = { leftX: 0.4, rightX: 0.45, leftY: 0.5, rightY: 0.55 };
  const outlier = { leftX: 1, rightX: 1, leftY: 1, rightY: 1 };
  assert.deepEqual(medianIris([steady, outlier, steady]), steady);
});
