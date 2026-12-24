import assert from "node:assert/strict";
import { test } from "node:test";
import { formatClock, formatDuration } from "./utils.ts";

test("formats session positions", () => {
  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(65_900), "1:05");
});

test("formats durations without ever showing 60 seconds", () => {
  assert.equal(formatDuration(0), "0.0s");
  assert.equal(formatDuration(5_240), "5.2s");
  assert.equal(formatDuration(59_949), "59.9s");
  assert.equal(formatDuration(59_960), "1m 00s");
  assert.equal(formatDuration(119_700), "2m 00s");
});
