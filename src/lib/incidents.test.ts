import assert from "node:assert/strict";
import { test } from "node:test";
import { IncidentTracker, type Sighting } from "./incidents.ts";

const away: Sighting = { key: "attention", label: "Looking away", delay: 1500 };
const phone: Sighting = { key: "cell phone", label: "Cell phone" };

const setup = () => {
  const tracker = new IncidentTracker();
  const see = (source: string, now: number, ...sightings: Sighting[]) =>
    tracker.update(source, sightings, now, () => `shot@${now}`);
  return { tracker, see };
};

test("a brief glance is ignored, and glances do not add up", () => {
  const { tracker, see } = setup();
  see("face", 0, away);
  see("face", 1400, away);
  see("face", 1450);
  see("face", 1500, away);
  see("face", 2900, away);
  assert.equal(tracker.incidents.length, 0);
});

test("ten seconds of looking away is one incident", () => {
  const { tracker, see } = setup();
  for (let t = 1000; t <= 11000; t += 100) see("face", t, away);
  assert.deepEqual(tracker.incidents, [
    { id: 0, label: "Looking away", start: 1000, end: null, snapshot: "shot@2500" },
  ]);

  see("face", 11100);
  assert.equal(tracker.incidents[0].end, null);
  see("face", 13000);
  assert.equal(tracker.incidents[0].end, 11000);
});

test("changing the reason does not restart the delay", () => {
  const { tracker, see } = setup();
  see("face", 0, away);
  see("face", 1000, { ...away, label: "No face detected" });
  see("face", 1600, away);
  assert.equal(tracker.incidents.length, 1);
});

test("an object counts at once and a missed detection does not split it", () => {
  const { tracker, see } = setup();
  assert.equal(see("object", 0, phone).length, 1);
  see("object", 900);
  assert.equal(see("object", 1800, phone).length, 0);
  assert.equal(tracker.incidents.length, 1);
});

test("a slow source keeps its incident open", () => {
  const { tracker, see } = setup();
  see("object", 0, phone);
  see("face", 4000);
  see("object", 5000, phone);
  assert.equal(tracker.incidents.length, 1);
  assert.equal(tracker.incidents[0].end, null);
});

test("coming back after the gap is a new incident", () => {
  const { tracker, see } = setup();
  see("object", 0, phone);
  see("object", 2000);
  see("object", 3000, phone);
  assert.deepEqual(tracker.incidents.map((i) => [i.id, i.start, i.end]), [
    [1, 3000, null],
    [0, 0, 0],
  ]);
});

test("finishing the session ends open incidents", () => {
  const { tracker, see } = setup();
  see("object", 0, phone, { key: "book", label: "Book" });
  see("object", 900, phone);
  tracker.finish();
  assert.deepEqual(tracker.incidents.map((i) => i.end), [0, 900]);
});
