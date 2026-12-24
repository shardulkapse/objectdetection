import type { FaceInfo } from "@/hooks/use-proctoring";
import type { Iris } from "@/lib/gaze";

function Reading({ label, x, y }: { label: string; x: number; y: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
      <div className="text-[11px] font-extrabold tracking-wide text-slate-200/70">
        {label}
      </div>
      <div className="mt-1 text-xs font-bold tabular-nums text-slate-100">
        X {x.toFixed(2)} • Y {y.toFixed(2)}
      </div>
    </div>
  );
}

export function Telemetry({
  face,
  baseline,
  calibrating,
}: {
  face: FaceInfo;
  baseline: Iris;
  calibrating: boolean;
}) {
  return (
    <>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-sm font-extrabold">Telemetry</div>
          <div className="mt-0.5 text-xs text-slate-300/80">
            Looking:{" "}
            <span className="font-bold text-slate-100">
              {face.isLookingAtScreen ? "Yes" : "No"}
            </span>
          </div>
        </div>
        <div className="text-xs text-slate-300/80">
          {calibrating ? "Collecting samples…" : "Ready"}
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Reading label="Iris (L)" x={face.iris.leftX} y={face.iris.leftY} />
        <Reading label="Iris (R)" x={face.iris.rightX} y={face.iris.rightY} />
        <Reading label="Baseline (L)" x={baseline.leftX} y={baseline.leftY} />
        <Reading label="Baseline (R)" x={baseline.rightX} y={baseline.rightY} />
      </div>
    </>
  );
}
