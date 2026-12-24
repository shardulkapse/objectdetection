"use client";

import { useRef } from "react";
import { EventLog } from "@/components/event-log";
import { SensitivityControls } from "@/components/sensitivity-controls";
import { Telemetry } from "@/components/telemetry";
import {
  useProctoring,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type Status,
} from "@/hooks/use-proctoring";

const STARTING = {
  label: "Starting",
  className: "border-white/15 bg-white/5 text-slate-200/90",
};

const BADGES: Record<Status, { label: string; className: string }> = {
  "Loading models": STARTING,
  "Starting camera": STARTING,
  Running: {
    label: "Live",
    className: "border-emerald-400/30 bg-emerald-500/15 text-emerald-100",
  },
  Calibrating: {
    label: "Calibrating",
    className: "border-indigo-400/35 bg-indigo-500/15 text-indigo-100",
  },
  Stopped: { ...STARTING, label: "Stopped" },
  Error: {
    label: "Error",
    className: "border-rose-400/35 bg-rose-500/15 text-rose-100",
  },
};

export default function ProctoringPOCPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const {
    status,
    modelReady,
    cameraReady,
    log,
    incidents,
    face,
    baseline,
    thresholds,
    stop,
    startCalibration,
    changeThresholds,
  } = useProctoring(videoRef);

  const badge = BADGES[status];
  const openIncident = incidents.find((i) => i.end === null);
  const attentionOk = face.faceCount === 1 && !openIncident;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(900px_600px_at_20%_10%,rgba(99,102,241,0.28),transparent_55%),radial-gradient(800px_520px_at_85%_20%,rgba(34,197,94,0.18),transparent_55%),radial-gradient(900px_600px_at_50%_95%,rgba(244,63,94,0.14),transparent_60%)]" />
        <div className="absolute inset-0 bg-linear-to-b from-slate-950 via-slate-950 to-black" />
      </div>

      <div className="mx-auto max-w-6xl px-5 py-6">
        {/* header */}
        <header className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-5 py-4 shadow-[0_20px_60px_rgba(0,0,0,0.35)] backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-linear-to-br from-sky-400 to-violet-400 shadow-[0_0_0_6px_rgba(99,102,241,0.15)]" />
            <div>
              <div className="text-base font-extrabold tracking-tight">
                Proctoring POC
              </div>
              <div className="text-xs text-slate-300/80">
                Next.js • FaceMesh (iris calibration) • coco-ssd
              </div>
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${badge.className}`}
          >
            {badge.label}
          </span>
        </header>

        <main className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_0.85fr]">
          {/* Left: Preview */}
          <section className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[0_18px_55px_rgba(0,0,0,0.35)] backdrop-blur">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-sm font-extrabold">Camera Preview</div>
                <div className="mt-0.5 text-xs text-slate-300/80">
                  {cameraReady ? "Camera ready" : "Starting…"} •{" "}
                  {modelReady ? "Models ready" : "Loading…"}
                </div>
              </div>

              <div className="text-xs text-slate-300/80">
                Face count:{" "}
                <span className="font-bold text-slate-100">
                  {face.faceCount}
                </span>
              </div>
            </div>

            <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
              <video
                ref={videoRef}
                width={VIDEO_WIDTH}
                height={VIDEO_HEIGHT}
                className="h-auto w-full"
                playsInline
                muted
              />

              <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 backdrop-blur">
                <span
                  className={`h-2.5 w-2.5 rounded-full shadow-[0_0_0_6px_rgba(255,255,255,0.06)] ${
                    attentionOk ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                <span className="text-xs font-bold">
                  {attentionOk
                    ? "Attention OK"
                    : (openIncident?.label ??
                      face.violationReason ??
                      "Attention issue")}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={startCalibration}
                disabled={status !== "Running"}
                className="rounded-xl border border-indigo-400/35 bg-linear-to-b from-indigo-500/35 to-indigo-500/15 px-4 py-2 text-xs font-extrabold tracking-wide text-white shadow-[0_10px_25px_rgba(0,0,0,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Calibrate gaze
              </button>

              <button
                onClick={stop}
                disabled={status !== "Running" && status !== "Calibrating"}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-extrabold tracking-wide text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Stop
              </button>

              <SensitivityControls
                thresholds={thresholds}
                onChange={changeThresholds}
              />
            </div>
          </section>

          {/* Right: Telemetry + Logs */}
          <section className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[0_18px_55px_rgba(0,0,0,0.35)] backdrop-blur">
            <Telemetry
              face={face}
              baseline={baseline}
              calibrating={status === "Calibrating"}
            />

            <div className="my-4 h-px w-full bg-white/10" />

            <EventLog log={log} incidents={incidents} />

            <div className="mt-4 rounded-2xl border border-white/10 bg-linear-to-b from-indigo-500/10 to-black/10 p-3 text-xs text-slate-100/85">
              Tip: Click <span className="font-extrabold">Calibrate gaze</span>{" "}
              while staring at the center. If it’s too strict, increase
              thresholds.
            </div>
          </section>
        </main>

        <footer className="mt-6 text-center text-xs text-slate-200/60">
          POC only — add privacy/consent UX before real use.
        </footer>
      </div>
    </div>
  );
}
