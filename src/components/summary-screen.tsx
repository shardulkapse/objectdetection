import { IncidentList } from "@/components/incident-list";
import { IncidentTimeline } from "@/components/incident-timeline";
import { Button } from "@/components/ui/button";
import type { Incident } from "@/lib/incidents";
import { formatClock } from "@/lib/utils";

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
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Session summary
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatClock(endedAt - startedAt)} long, {incidents.length}{" "}
            {incidents.length === 1 ? "incident" : "incidents"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => downloadJson({ startedAt, endedAt, incidents })}
          >
            Export JSON
          </Button>
          <Button onClick={onRestart}>New session</Button>
        </div>
      </div>

      {notice && (
        <p
          role="alert"
          className="rounded-lg border border-amber-400/40 p-3 text-sm"
        >
          {notice}
        </p>
      )}

      {incidents.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <h3 className="mb-3 text-sm font-medium">Timeline</h3>
          <IncidentTimeline
            incidents={incidents}
            startedAt={startedAt}
            endedAt={endedAt}
          />
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-medium">Incidents</h3>
        <IncidentList incidents={incidents} startedAt={startedAt} />
      </div>

      <p className="text-xs text-muted-foreground">
        Nothing is saved. Starting a new session or closing this tab discards
        this summary. The export includes the snapshots.
      </p>
    </section>
  );
}
