import { useEffect, useState } from "react";
import { IncidentList } from "@/components/incident-list";
import { SensitivityControls } from "@/components/sensitivity-controls";
import { Telemetry } from "@/components/telemetry";
import { Button } from "@/components/ui/button";
import type { FaceInfo } from "@/hooks/use-proctoring";
import type { Gaze, Thresholds } from "@/lib/gaze";
import type { Incident } from "@/lib/incidents";
import { formatClock } from "@/lib/utils";

function Elapsed({ since }: { since: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setElapsed(Date.now() - since), 1000);
    return () => clearInterval(timer);
  }, [since]);
  return <span className="tabular-nums">{formatClock(elapsed)}</span>;
}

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
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Session running</h2>
          <p className="text-sm text-muted-foreground">
            <Elapsed since={startedAt} />
          </p>
        </div>
        <Button variant="destructive" onClick={onStop}>
          End session
        </Button>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">
          Incidents ({incidents.length})
        </h3>
        <div className="max-h-80 overflow-auto">
          <IncidentList incidents={incidents} startedAt={startedAt} />
        </div>
      </div>

      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer text-sm font-medium">
          Debug panel
        </summary>
        <div className="mt-4 space-y-5">
          <SensitivityControls
            thresholds={thresholds}
            onChange={onThresholdsChange}
          />
          <Telemetry face={face} baseline={baseline} />
          <Button variant="outline" size="sm" onClick={onCalibrate}>
            Recalibrate
          </Button>
        </div>
      </details>
    </div>
  );
}
