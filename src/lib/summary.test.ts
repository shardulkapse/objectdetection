import assert from "node:assert/strict";
import { test } from "node:test";
import { bubbleScale, flaggedTime } from "./summary.ts";

const incident = (start: number, end: number | null) => ({
  id: start,
  label: "Looking away",
  start,
  end,
  snapshot: "",
});

test("uses the finest bubble step that fits one row", () => {
  assert.deepEqual(bubbleScale(2_500).marks, [0, 1, 2]);
  assert.equal(bubbleScale(2_500).per, "second");
  assert.equal(bubbleScale(33_000).marks.length, 33);
  assert.equal(bubbleScale(34_000).per, "2 seconds");

  const long = bubbleScale(1_960_000); // 32:40
  assert.equal(long.per, "minute");
  assert.equal(long.marks.at(-1), 32);
});

test("always has at least one bubble", () => {
  assert.deepEqual(bubbleScale(0).marks, [0]);
});

test("counts overlapping incidents once", () => {
  assert.equal(flaggedTime([], 100), 0);
  assert.equal(
    flaggedTime([incident(50, 60), incident(0, 20), incident(10, 30)], 100),
    40,
  );
  assert.equal(flaggedTime([incident(0, 90), incident(10, 20)], 100), 90);
  assert.equal(flaggedTime([incident(80, null)], 100), 20);
});
