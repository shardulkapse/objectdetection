import type { FaceInfo } from "@/hooks/use-proctoring";
import type { Gaze } from "@/lib/gaze";

const position = (x: number, y: number) =>
  `X ${x.toFixed(2)} • Y ${y.toFixed(2)}`;

const headAngle = ({ yaw, pitch }: Gaze) =>
  `Yaw ${yaw.toFixed(0)}° • Pitch ${pitch.toFixed(0)}°`;

export function Telemetry({
  face: { gaze, violationReason },
  baseline,
  calibrating,
}: {
  face: FaceInfo;
  baseline: Gaze;
  calibrating: boolean;
}) {
  const readings = [
    ["Iris (L)", position(gaze.leftX, gaze.leftY)],
    ["Iris (R)", position(gaze.rightX, gaze.rightY)],
    ["Baseline (L)", position(baseline.leftX, baseline.leftY)],
    ["Baseline (R)", position(baseline.rightX, baseline.rightY)],
    ["Head", headAngle(gaze)],
    ["Baseline (head)", headAngle(baseline)],
  ];

  return (
    <>
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-sm font-extrabold">Telemetry</div>
          <div className="mt-0.5 text-xs text-slate-300/80">
            Looking:{" "}
            <span className="font-bold text-slate-100">
              {violationReason ? "No" : "Yes"}
            </span>
          </div>
        </div>
        <div className="text-xs text-slate-300/80">
          {calibrating ? "Collecting samples…" : "Ready"}
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {readings.map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-white/10 bg-black/20 p-3"
          >
            <div className="text-[11px] font-extrabold tracking-wide text-slate-200/70">
              {label}
            </div>
            <div className="mt-1 text-xs font-bold tabular-nums text-slate-100">
              {value}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
