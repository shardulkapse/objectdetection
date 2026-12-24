import { Bubble } from "@/components/bubble";
import type { Incident } from "@/lib/incidents";
import { bubbleScale } from "@/lib/summary";
import { formatClock, formatDuration } from "@/lib/utils";

/** One row of bubbles per kind of incident, filled where it was going on. */
export function IncidentTimeline({
  incidents,
  startedAt,
  endedAt,
}: {
  incidents: Incident[];
  startedAt: number;
  endedAt: number;
}) {
  const { stepMs, per, marks } = bubbleScale(endedAt - startedAt);
  const labels = [...new Set(incidents.map((i) => i.label))];
  const describe = (i: Incident) =>
    `at ${formatClock(i.start - startedAt)} for ${formatDuration((i.end ?? endedAt) - i.start)}`;

  return (
    <section>
      <h3 className="mb-2.5 text-lg font-semibold">
        One bubble per {per}, filled where something was flagged
      </h3>
      {labels.map((label) => {
        const own = incidents.filter((i) => i.label === label);
        return (
          <div
            key={label}
            className="flex flex-col gap-2 px-2.5 py-2 even:bg-muted sm:flex-row sm:items-center"
          >
            <span className="w-32 shrink-0 text-[15px] leading-tight font-medium">
              {label}
            </span>
            <div
              role="img"
              aria-label={`${label}: ${own.map(describe).join(", ")}`}
              className="flex flex-wrap gap-1"
            >
              {marks.map((mark, n) => {
                const from = startedAt + n * stepMs;
                const hit = own.find(
                  (i) => i.start < from + stepMs && (i.end ?? endedAt) >= from,
                );
                return (
                  <Bubble
                    key={mark}
                    filled={!!hit}
                    title={hit && `${label} ${describe(hit)}`}
                  >
                    {mark}
                  </Bubble>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
