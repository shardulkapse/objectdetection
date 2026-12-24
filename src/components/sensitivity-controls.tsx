import type { Thresholds } from "@/lib/gaze";

const SLIDERS = [
  { key: "horizontal", label: "Horizontal", min: 0.08, max: 0.3 },
  { key: "vertical", label: "Vertical", min: 0.1, max: 0.35 },
] as const;

export function SensitivityControls({
  thresholds,
  onChange,
}: {
  thresholds: Thresholds;
  onChange: (next: Thresholds) => void;
}) {
  return (
    <div className="min-w-70 flex-1 rounded-2xl border border-white/10 bg-black/20 p-3">
      <div className="text-xs font-extrabold text-slate-100/90">Sensitivity</div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {SLIDERS.map(({ key, label, min, max }) => (
          <label
            key={key}
            className="grid grid-cols-[86px_1fr_44px] items-center gap-2 text-xs"
          >
            <span className="font-bold text-slate-200/80">{label}</span>
            <input
              type="range"
              min={min}
              max={max}
              step={0.01}
              value={thresholds[key]}
              onChange={(e) =>
                onChange({ ...thresholds, [key]: Number(e.target.value) })
              }
              className="w-full accent-indigo-400"
            />
            <span className="text-right tabular-nums text-slate-200/80">
              {thresholds[key].toFixed(2)}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
