export type Incident = {
  id: number;
  label: string;
  start: number;
  /** null while it is still going on. */
  end: number | null;
  /** JPEG data URL taken when the incident was raised. */
  snapshot: string;
};

/** Something wrong in the current reading. `delay` is how long (ms) it must last to count. */
export type Sighting = { key: string; label: string; delay?: number };

/** Gaps shorter than this (ms) stay within one incident. */
const MERGE_GAP = 2000;

/** Turns repeated readings into incidents with a start and an end. */
export class IncidentTracker {
  /** Newest first. shortcut: kept in memory with snapshots, cap or persist for hours-long sessions. */
  incidents: Incident[] = [];
  private pending = new Map<string, number>();
  private open = new Map<string, { id: number; lastSeen: number }>();

  /**
   * Feeds everything `source` sees right now; an empty list means all clear.
   * Sources update at their own pace, so each only affects its own incidents.
   * Returns the incidents raised by this reading.
   */
  update(
    source: string,
    sightings: Sighting[],
    now: number,
    takeSnapshot: () => string,
  ) {
    const raised: Incident[] = [];
    const seen = new Set<string>();

    for (const { key, label, delay = 0 } of sightings) {
      const id = `${source}:${key}`;
      seen.add(id);

      const current = this.open.get(id);
      if (current) {
        current.lastSeen = now;
        continue;
      }

      const start = this.pending.get(id) ?? now;
      if (now - start < delay) {
        this.pending.set(id, start);
        continue;
      }
      this.pending.delete(id);

      const incident = {
        id: this.incidents.length,
        label,
        start,
        end: null,
        snapshot: takeSnapshot(),
      };
      this.incidents = [incident, ...this.incidents];
      this.open.set(id, { id: incident.id, lastSeen: now });
      raised.push(incident);
    }

    const isGone = (id: string) =>
      id.startsWith(`${source}:`) && !seen.has(id);
    for (const id of this.pending.keys()) {
      if (isGone(id)) this.pending.delete(id);
    }
    for (const [id, { lastSeen }] of this.open) {
      if (isGone(id) && now - lastSeen >= MERGE_GAP) this.close(id);
    }
    return raised;
  }

  /** Ends everything still open, for when the session stops. */
  finish() {
    for (const id of this.open.keys()) this.close(id);
  }

  private close(key: string) {
    const { id, lastSeen } = this.open.get(key)!;
    this.open.delete(key);
    this.incidents = this.incidents.map((i) =>
      i.id === id ? { ...i, end: lastSeen } : i,
    );
  }
}
