import type { Thresholds } from "@/lib/gaze";

const SLIDERS = [
  { key: "horizontal", label: "Horizontal", min: 0.08, max: 0.3, step: 0.01, digits: 2, unit: "" },
  { key: "vertical", label: "Vertical", min: 0.1, max: 0.35, step: 0.01, digits: 2, unit: "" },
  { key: "headAngle", label: "Head angle", min: 10, max: 45, step: 1, digits: 0, unit: "°" },
  { key: "awayDelay", label: "Away delay", min: 0.5, max: 5, step: 0.1, digits: 1, unit: "s" },
] as const;

export function SensitivityControls({
  thresholds,
  onChange,
}: {
  thresholds: Thresholds;
  onChange: (next: Thresholds) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Higher values are more forgiving.
      </p>
      {SLIDERS.map(({ key, label, min, max, step, digits, unit }) => (
        <label
          key={key}
          className="grid grid-cols-[80px_1fr_40px] items-center gap-2 text-xs"
        >
          {label}
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={thresholds[key]}
            onChange={(e) =>
              onChange({ ...thresholds, [key]: Number(e.target.value) })
            }
            className="w-full accent-primary"
          />
          <span className="text-right tabular-nums">
            {thresholds[key].toFixed(digits)}
            {unit}
          </span>
        </label>
      ))}
    </div>
  );
}
