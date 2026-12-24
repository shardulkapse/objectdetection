import { IncidentTimeline } from "@/components/incident-timeline";
import { SheetTitle } from "@/components/sheet-title";
import { Button } from "@/components/ui/button";
import type { Incident } from "@/lib/incidents";
import { flaggedTime } from "@/lib/summary";
import { formatClock, formatDuration } from "@/lib/utils";

type Session = { startedAt: number; endedAt: number; incidents: Incident[] };

const iso = (ts: number) => new Date(ts).toISOString();

const downloadJson = ({ startedAt, endedAt, incidents }: Session) => {
  const report = {
    startedAt: iso(startedAt),
    endedAt: iso(endedAt),
    incidents: incidents.map(({ label, start, end, snapshot }) => ({
      label,
      start: iso(start),
      end: iso(end ?? endedAt),
      snapshot,
    })),
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `proctoring-session-${iso(startedAt).slice(0, 19).replaceAll(":", "-")}.json`;
  link.click();
  URL.revokeObjectURL(url);
};

export function SummaryScreen({
  startedAt,
  endedAt,
  incidents: newestFirst,
  notice,
  onRestart,
}: Session & { notice: string | null; onRestart: () => void }) {
  const incidents = [...newestFirst].reverse();

  return (
    <section className="space-y-6">
      <SheetTitle
        title="Session summary"
        fields={[
          { label: "Length", value: formatClock(endedAt - startedAt) },
          { label: "Incidents", value: incidents.length },
          {
            label: "Flagged time",
            value: formatDuration(flaggedTime(incidents, endedAt)),
          },
        ]}
      />

      {notice && (
        <p role="alert" className="border border-foreground px-4 py-3 font-medium">
          {notice}
        </p>
      )}

      {incidents.length === 0 ? (
        <p className="text-lg">Nothing was flagged in this session.</p>
      ) : (
        <>
          <IncidentTimeline
            incidents={incidents}
            startedAt={startedAt}
            endedAt={endedAt}
          />
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
            {incidents.map((i) => (
              <li key={i.id} className="border">
                {/* eslint-disable-next-line @next/next/no-img-element -- in-memory data URL */}
                <img
                  src={i.snapshot}
                  alt={`Snapshot: ${i.label}`}
                  className="w-full"
                />
                <div className="px-3 py-2.5">
                  <div className="font-semibold">{i.label}</div>
                  <div className="tabular-nums">
                    {formatClock(i.start - startedAt)},{" "}
                    {formatDuration((i.end ?? endedAt) - i.start)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={onRestart}>New session</Button>
        <Button
          variant="outline"
          onClick={() => downloadJson({ startedAt, endedAt, incidents })}
        >
          Export JSON
        </Button>
        <p className="flex-[1_1_260px]">
          Nothing is saved. Starting a new session or closing this tab discards
          this summary. The export includes the snapshots.
        </p>
      </div>
    </section>
  );
}
