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
    return <p className="bg-muted px-3 py-2">Nothing so far.</p>;
  }

  return (
    <ul>
      {incidents.map((i) => (
        <li
          key={i.id}
          className="flex gap-3.5 px-3 py-2 tabular-nums odd:bg-muted"
        >
          <span className="w-13 shrink-0 font-semibold">
            {formatClock(i.start - startedAt)}
          </span>
          <span className="flex-1">{i.label}</span>
          <span>
            {i.end === null ? "now" : formatDuration(i.end - i.start)}
          </span>
        </li>
      ))}
    </ul>
  );
}
