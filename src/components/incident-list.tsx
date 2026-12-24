import type { Incident } from "@/lib/incidents";
import { formatClock, formatDuration } from "@/lib/utils";

export function IncidentList({
  incidents,
  startedAt,
}: {
  incidents: Incident[];
  startedAt: number;
}) {
  if (incidents.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        No incidents.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {incidents.map((i) => (
        <li
          key={i.id}
          className="flex items-center gap-3 rounded-lg border bg-background/40 p-3"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- in-memory data URL */}
          <img
            src={i.snapshot}
            alt={`Snapshot: ${i.label}`}
            className="h-14 rounded-md"
          />
          <div className="min-w-0">
            <div className="text-sm font-medium">{i.label}</div>
            <div className="mt-0.5 text-xs tabular-nums text-muted-foreground">
              at {formatClock(i.start - startedAt)} •{" "}
              {i.end === null ? "ongoing" : formatDuration(i.end - i.start)}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
