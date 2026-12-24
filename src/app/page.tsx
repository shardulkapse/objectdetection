"use client";

import { useRef } from "react";
import { CalibrationOverlay } from "@/components/calibration-overlay";
import { CameraView } from "@/components/camera-view";
import { IntroScreen } from "@/components/intro-screen";
import { LivePanel } from "@/components/live-panel";
import { SetupPanel } from "@/components/setup-panel";
import { SummaryScreen } from "@/components/summary-screen";
import { useProctoring } from "@/hooks/use-proctoring";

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
    <div className="mx-auto min-h-dvh max-w-6xl px-5 py-6">
      <header className="mb-6 border-b pb-4">
        <h1 className="font-semibold">Webcam Proctoring Demo</h1>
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
          <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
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
            <section className="rounded-xl border bg-card p-5">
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
