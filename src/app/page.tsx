"use client";

import { useEffect, useRef, useState } from "react";
import { CalibrationOverlay } from "@/components/calibration-overlay";
import { CameraView } from "@/components/camera-view";
import { IntroScreen } from "@/components/intro-screen";
import { LivePanel } from "@/components/live-panel";
import { SetupPanel } from "@/components/setup-panel";
import { SheetTitle } from "@/components/sheet-title";
import { SummaryScreen } from "@/components/summary-screen";
import { useProctoring } from "@/hooks/use-proctoring";
import { formatClock } from "@/lib/utils";

function Elapsed({ since }: { since: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setElapsed(Date.now() - since), 1000);
    return () => clearInterval(timer);
  }, [since]);
  return formatClock(elapsed);
}

/** The black block a scanner lines the sheet up with. */
const RegistrationMark = () => (
  <span aria-hidden className="h-4 w-8.5 bg-foreground" />
);

export default function ProctoringPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const {
    status,
    error,
    startedAt,
    endedAt,
    incidents,
    face,
    baseline,
    calibrationProgress,
    thresholds,
    start,
    stop,
    startCalibration,
    cancelCalibration,
    changeThresholds,
  } = useProctoring(videoRef);

  const openIncident = incidents.find((i) => i.end === null);

  return (
    <div className="mx-auto min-h-dvh max-w-7xl px-4 py-7 sm:px-10">
      <header className="mb-5 flex items-center justify-between gap-4">
        <RegistrationMark />
        <h1 className="font-semibold text-sheet">Webcam Proctoring Demo</h1>
        <RegistrationMark />
      </header>

      <main>
        {status === "Idle" ? (
          <IntroScreen onStart={start} />
        ) : status === "Stopped" ? (
          <SummaryScreen
            startedAt={startedAt!}
            endedAt={endedAt!}
            incidents={incidents}
            notice={error}
            onRestart={start}
          />
        ) : (
          // Setup and live share this tree so the video element keeps its stream.
          <div className="grid items-start gap-x-7 gap-y-5 lg:grid-cols-[3fr_2fr]">
            <div className="lg:col-span-2">
              <SheetTitle
                title={startedAt === null ? "Get ready" : "Session in progress"}
                fields={
                  startedAt === null
                    ? []
                    : [
                        { label: "Time", value: <Elapsed since={startedAt} /> },
                        { label: "Incidents", value: incidents.length },
                      ]
                }
              />
            </div>
            <CameraView
              videoRef={videoRef}
              state={
                startedAt === null
                  ? null
                  : openIncident
                    ? { ok: false, text: openIncident.label }
                    : { ok: true, text: "All good" }
              }
            />
            <section>
              {startedAt === null ? (
                <SetupPanel
                  status={status}
                  error={error}
                  faceCount={face.faceCount}
                  onCalibrate={startCalibration}
                  onRetry={start}
                />
              ) : (
                <LivePanel
                  startedAt={startedAt}
                  incidents={incidents}
                  face={face}
                  baseline={baseline}
                  thresholds={thresholds}
                  onThresholdsChange={changeThresholds}
                  onCalibrate={startCalibration}
                  onStop={() => stop()}
                />
              )}
            </section>
            {status === "Calibrating" && (
              <CalibrationOverlay
                progress={calibrationProgress}
                faceCount={face.faceCount}
                onCancel={cancelCalibration}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
