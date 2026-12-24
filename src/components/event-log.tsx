import type { LogEntry } from "@/hooks/use-proctoring";

export function EventLog({ log }: { log: LogEntry[] }) {
  return (
    <>
      <div className="text-sm font-extrabold">Recent events</div>
      <div className="mt-3 space-y-3 max-h-60 overflow-auto">
        {log.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-black/10 p-3 text-xs text-slate-200/70">
            No events yet.
          </div>
        ) : (
          log.map((l) => (
            <div
              key={l.id}
              className="flex gap-3 rounded-2xl border border-white/10 bg-black/20 p-3"
            >
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-400 shadow-[0_0_0_6px_rgba(99,102,241,0.12)]" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-100">{l.text}</div>
                <div className="mt-1 text-[11px] text-slate-200/60">
                  {new Date(l.ts).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
