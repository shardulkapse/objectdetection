import type { LogEntry } from "@/hooks/use-proctoring";
import type { Incident } from "@/lib/incidents";

const time = (ts: number) => new Date(ts).toLocaleTimeString();

export function EventLog({
  log,
  incidents,
}: {
  log: LogEntry[];
  incidents: Incident[];
}) {
  const events = [
    ...log.map((l) => ({
      key: `log-${l.id}`,
      ts: l.ts,
      text: l.text,
      detail: time(l.ts),
      snapshot: null,
    })),
    ...incidents.slice(0, 10).map((i) => ({
      key: `incident-${i.id}`,
      ts: i.start,
      text: i.label,
      detail: `${time(i.start)} • ${
        i.end === null ? "ongoing" : `${((i.end - i.start) / 1000).toFixed(1)}s`
      }`,
      snapshot: i.snapshot,
    })),
  ]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 10);

  return (
    <>
      <div className="text-sm font-extrabold">Recent events</div>
      <div className="mt-3 space-y-3 max-h-60 overflow-auto">
        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-black/10 p-3 text-xs text-slate-200/70">
            No events yet.
          </div>
        ) : (
          events.map((e) => (
            <div
              key={e.key}
              className="flex gap-3 rounded-2xl border border-white/10 bg-black/20 p-3"
            >
              <span
                className={`mt-1 h-2 w-2 shrink-0 rounded-full shadow-[0_0_0_6px_rgba(99,102,241,0.12)] ${
                  e.snapshot ? "bg-rose-400" : "bg-indigo-400"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-100">{e.text}</div>
                <div className="mt-1 text-[11px] text-slate-200/60">
                  {e.detail}
                </div>
              </div>
              {e.snapshot && (
                // eslint-disable-next-line @next/next/no-img-element -- in-memory data URL
                <img
                  src={e.snapshot}
                  alt={`Snapshot: ${e.text}`}
                  className="h-10 rounded-md"
                />
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
