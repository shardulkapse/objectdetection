import type { Incident } from "@/lib/incidents";
import { formatClock, formatDuration } from "@/lib/utils";

/** One lane per kind of incident; the incident list holds the same data as text. */
export function IncidentTimeline({
  incidents,
  startedAt,
  endedAt,
}: {
  incidents: Incident[];
  startedAt: number;
  endedAt: number;
}) {
  const total = Math.max(1, endedAt - startedAt);
  const labels = [...new Set(incidents.map((i) => i.label))];

  return (
    <div className="space-y-3">
      {labels.map((label) => (
        <div key={label}>
          <div className="mb-1 text-xs text-muted-foreground">{label}</div>
          <div className="relative h-4 rounded bg-muted">
            {incidents
              .filter((i) => i.label === label)
              .map((i) => {
                const end = i.end ?? endedAt;
                return (
                  <div
                    key={i.id}
                    title={`${label}: at ${formatClock(i.start - startedAt)}, ${formatDuration(end - i.start)}`}
                    className="absolute inset-y-0 min-w-1 rounded bg-rose-400 ring-1 ring-card hover:bg-rose-300"
                    style={{
                      left: `min(${((i.start - startedAt) / total) * 100}%, 100% - 4px)`,
                      width: `${((end - i.start) / total) * 100}%`,
                    }}
                  />
                );
              })}
          </div>
        </div>
      ))}
      <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
        <span>0:00</span>
        <span>{formatClock(total)}</span>
      </div>
    </div>
  );
}
