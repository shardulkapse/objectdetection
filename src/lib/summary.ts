import type { Incident } from "./incidents";

const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600]; // seconds
const MAX_BUBBLES = 33; // what fits on one row of the summary

/** Splits a session into equal bubbles, using the finest step that fits one row. */
export function bubbleScale(totalMs: number) {
  const seconds = Math.max(1, totalMs / 1000);
  const step =
    STEPS.find((s) => seconds / s <= MAX_BUBBLES) ?? STEPS[STEPS.length - 1];
  const unit = step < 60 ? "second" : "minute";
  const size = step < 60 ? step : step / 60;
  return {
    stepMs: step * 1000,
    per: size === 1 ? unit : `${size} ${unit}s`,
    /** The number printed in each bubble: where it starts, in `unit`s. */
    marks: Array.from({ length: Math.ceil(seconds / step) }, (_, i) => i * size),
  };
}

/** Time (ms) with at least one incident going on; overlaps count once. */
export function flaggedTime(incidents: Incident[], endedAt: number) {
  let total = 0;
  let covered = 0;
  for (const i of [...incidents].sort((a, b) => a.start - b.start)) {
    const end = i.end ?? endedAt;
    total += Math.max(0, end - Math.max(i.start, covered));
    covered = Math.max(covered, end);
  }
  return total;
}
