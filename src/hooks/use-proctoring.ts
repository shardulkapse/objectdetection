import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  DEFAULT_BASELINE,
  lookingAwayReason,
  medianGaze,
  readGaze,
  type Gaze,
  type Thresholds,
} from "@/lib/gaze";
import {
  IncidentTracker,
  type Incident,
  type Sighting,
} from "@/lib/incidents";
import { loadModels } from "@/lib/models";

export type Status =
  | "Loading models"
  | "Starting camera"
  | "Calibrating"
  | "Running"
  | "Stopped"
  | "Error";

export type FaceInfo = {
  faceCount: number;
  /** What is wrong in this very frame, before any delay. */
  violationReason: string | null;
  gaze: Gaze;
};

export type LogEntry = { id: number; ts: number; text: string };

export const VIDEO_WIDTH = 640;
export const VIDEO_HEIGHT = 420;
const VIDEO_FPS = 12;

const DETECT_INTERVAL = 900; // ms
const TARGET_OBJECTS = ["book", "cell phone", "laptop", "remote"];
const CALIBRATION_SAMPLES = 30;

const captureFrame = (video: HTMLVideoElement) => {
  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  canvas.getContext("2d")?.drawImage(video, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  return canvas.toDataURL("image/jpeg", 0.86);
};

export function useProctoring(videoRef: RefObject<HTMLVideoElement | null>) {
  const [active, setActive] = useState(true);
  const [status, setStatus] = useState<Status>("Loading models");
  const [modelReady, setModelReady] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [face, setFace] = useState<FaceInfo>({
    faceCount: 0,
    violationReason: null,
    gaze: DEFAULT_BASELINE,
  });
  const [baseline, setBaseline] = useState(DEFAULT_BASELINE);
  const [thresholds, setThresholds] = useState<Thresholds>({
    horizontal: 0.18,
    vertical: 0.22,
    headAngle: 20,
    awayDelay: 1.5,
  });

  // The camera loops outlive a render, so they read these through refs.
  const baselineRef = useRef(baseline);
  const thresholdsRef = useRef(thresholds);
  const samplesRef = useRef<Gaze[] | null>(null); // null unless calibrating
  const nextLogId = useRef(0);

  const pushLog = useCallback((text: string) => {
    const entry = { id: nextLogId.current++, ts: Date.now(), text };
    setLog((prev) => [entry, ...prev].slice(0, 10));
  }, []);

  useEffect(() => {
    if (!active) return;

    let ended = false;
    let frame = 0;
    let detectTimer = 0;
    let stream: MediaStream | null = null;
    const tracker = new IncidentTracker();

    const release = () => {
      ended = true;
      cancelAnimationFrame(frame);
      window.clearInterval(detectTimer);
      stream?.getTracks().forEach((t) => t.stop());
      samplesRef.current = null;
      tracker.finish();
      setIncidents(tracker.incidents);
      setCameraReady(false);
    };

    const addCalibrationSample = (samples: Gaze[], gaze: Gaze) => {
      samples.push(gaze);
      if (samples.length < CALIBRATION_SAMPLES) return;

      const result = medianGaze(samples);
      samplesRef.current = null;
      baselineRef.current = result;
      setBaseline(result);
      setStatus("Running");
      pushLog("Calibration done.");
    };

    const run = async () => {
      const { objects, faceMesh } = await loadModels();
      if (ended) return;
      setModelReady(true);
      setStatus("Starting camera");

      const camera = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: VIDEO_WIDTH },
          height: { ideal: VIDEO_HEIGHT },
          frameRate: { ideal: VIDEO_FPS },
        },
        audio: false,
      });
      if (ended) {
        camera.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = camera;

      const video = videoRef.current;
      if (!video) throw new Error("videoRef not ready");
      video.srcObject = camera;
      await video.play();
      if (ended) return;
      setCameraReady(true);
      setStatus("Running");
      pushLog("Models loaded. Camera started. Click “Calibrate gaze”.");

      const report = (source: string, sightings: Sighting[]) => {
        const raised = tracker.update(source, sightings, Date.now(), () =>
          captureFrame(video),
        );
        setIncidents(tracker.incidents);
        for (const incident of raised) console.log("Incident:", incident);
      };

      faceMesh.onResults((results) => {
        if (ended) return;
        const faces = results.multiFaceLandmarks ?? [];
        const delay = thresholdsRef.current.awayDelay * 1000;

        if (faces.length !== 1) {
          const violationReason =
            faces.length === 0 ? "No face detected" : "Multiple faces detected";
          setFace((prev) => ({
            ...prev,
            faceCount: faces.length,
            violationReason,
          }));
          report("face", [
            faces.length === 0
              ? { key: "attention", label: violationReason, delay }
              : { key: "faces", label: violationReason },
          ]);
          return;
        }

        const gaze = readGaze(faces[0], video.videoHeight / video.videoWidth);
        const samples = samplesRef.current;
        if (samples) addCalibrationSample(samples, gaze);

        const violationReason = samples
          ? null
          : lookingAwayReason(gaze, baselineRef.current, thresholdsRef.current);
        setFace({ faceCount: 1, violationReason, gaze });
        // Same key as a missing face, so switching between the two does not reset the delay.
        report(
          "face",
          violationReason
            ? [{ key: "attention", label: violationReason, delay }]
            : [],
        );
      });

      const faceLoop = async () => {
        if (video.readyState >= 2) {
          try {
            await faceMesh.send({ image: video });
          } catch (e) {
            console.error("Face tracking error", e);
          }
        }
        if (!ended) frame = requestAnimationFrame(faceLoop);
      };
      frame = requestAnimationFrame(faceLoop);

      let detecting = false; // a slow detection must not pile up behind the timer
      const detect = async () => {
        if (detecting || video.readyState < 2) return;
        detecting = true;
        try {
          const found = (await objects.detect(video)).filter(
            (p) => TARGET_OBJECTS.includes(p.class) && p.score > 0.6,
          );
          if (ended) return;
          report(
            "object",
            found.map((p) => ({
              key: p.class,
              label: `Forbidden object: ${p.class}`,
            })),
          );
        } catch (e) {
          console.error("Detect error", e);
        } finally {
          detecting = false;
        }
      };
      detectTimer = window.setInterval(detect, DETECT_INTERVAL);
    };

    run().catch((e) => {
      if (ended) return;
      console.error(e);
      release();
      setStatus("Error");
      pushLog("Failed to start. Check console.");
    });

    return release;
  }, [active, pushLog, videoRef]);

  const stop = () => {
    setActive(false);
    setStatus("Stopped");
    pushLog("Stopped.");
  };

  const startCalibration = () => {
    samplesRef.current = [];
    setStatus("Calibrating");
    pushLog("Calibration started: look at the center and keep still…");
  };

  const changeThresholds = (next: Thresholds) => {
    thresholdsRef.current = next;
    setThresholds(next);
  };

  return {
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
  };
}
