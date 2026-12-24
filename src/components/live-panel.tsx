import { Bubble } from "@/components/bubble";
import { IncidentList } from "@/components/incident-list";
import { SensitivityControls } from "@/components/sensitivity-controls";
import { Telemetry } from "@/components/telemetry";
import { Button } from "@/components/ui/button";
import { readChecks, type FaceInfo } from "@/hooks/use-proctoring";
import type { Gaze, Thresholds } from "@/lib/gaze";
import type { Incident } from "@/lib/incidents";

const CHECKS = [
  { key: "eyes", text: "Eyes on screen" },
  { key: "people", text: "One person in view" },
  { key: "objects", text: "No phone, book or other device" },
] as const;

export function LivePanel({
  startedAt,
  incidents,
  face,
  baseline,
  thresholds,
  onThresholdsChange,
  onCalibrate,
  onStop,
}: {
  startedAt: number;
  incidents: Incident[];
  face: FaceInfo;
  baseline: Gaze;
  thresholds: Thresholds;
  onThresholdsChange: (next: Thresholds) => void;
  onCalibrate: () => void;
  onStop: () => void;
}) {
  const checks = readChecks(incidents);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2.5 text-lg font-semibold">Being checked right now</h3>
        <ul className="divide-y border-y">
          {CHECKS.map(({ key, text }) => (
            <li key={key} className="flex items-center gap-3 px-1 py-3">
              <span className="flex-1">{text}</span>
              <span className="sr-only">{checks[key] ? "Yes" : "No"}</span>
              <Bubble filled={checks[key]}>Y</Bubble>
              <Bubble filled={!checks[key]}>N</Bubble>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2.5 text-lg font-semibold">Marked so far</h3>
        <div className="max-h-60 overflow-auto">
          <IncidentList incidents={incidents} startedAt={startedAt} />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={onStop}>End session</Button>
        <Button variant="outline" onClick={onCalibrate}>
          Recalibrate
        </Button>
      </div>

      <details className="border-y px-1 py-3">
        <summary className="cursor-pointer font-medium">
          Debug panel
        </summary>
        <div className="mt-4 space-y-5">
          <SensitivityControls
            thresholds={thresholds}
            onChange={onThresholdsChange}
          />
          <Telemetry face={face} baseline={baseline} />
        </div>
      </details>
    </div>
  );
}
