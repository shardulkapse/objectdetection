import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  CENTERED_IRIS,
  isLookingAway,
  medianIris,
  readIris,
  type Iris,
  type Thresholds,
} from "@/lib/gaze";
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
  isLookingAtScreen: boolean;
  violationReason: string | null;
  iris: Iris;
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
  const [face, setFace] = useState<FaceInfo>({
    faceCount: 0,
    isLookingAtScreen: true,
    violationReason: null,
    iris: CENTERED_IRIS,
  });
  const [baseline, setBaseline] = useState(CENTERED_IRIS);
  const [thresholds, setThresholds] = useState<Thresholds>({
    horizontal: 0.18,
    vertical: 0.22,
  });

  // The camera loops outlive a render, so they read these through refs.
  const faceRef = useRef(face);
  const baselineRef = useRef(baseline);
  const thresholdsRef = useRef(thresholds);
  const samplesRef = useRef<Iris[] | null>(null); // null unless calibrating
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

    const release = () => {
      ended = true;
      cancelAnimationFrame(frame);
      window.clearInterval(detectTimer);
      stream?.getTracks().forEach((t) => t.stop());
      samplesRef.current = null;
      setCameraReady(false);
    };

    const updateFace = (next: Omit<FaceInfo, "iris"> & { iris?: Iris }) => {
      faceRef.current = { ...faceRef.current, ...next };
      setFace(faceRef.current);
    };

    const addCalibrationSample = (samples: Iris[], iris: Iris) => {
      samples.push(iris);
      if (samples.length < CALIBRATION_SAMPLES) return;

      const result = medianIris(samples);
      samplesRef.current = null;
      baselineRef.current = result;
      setBaseline(result);
      setStatus("Running");
      pushLog(
        `Calibration done. Baselines: LX ${result.leftX.toFixed(2)} RX ${result.rightX.toFixed(2)} LY ${result.leftY.toFixed(2)} RY ${result.rightY.toFixed(2)}`,
      );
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

      faceMesh.onResults((results) => {
        if (ended) return;
        const faces = results.multiFaceLandmarks ?? [];

        if (faces.length !== 1) {
          updateFace({
            faceCount: faces.length,
            isLookingAtScreen: false,
            violationReason:
              faces.length === 0 ? "No face detected" : "Multiple faces detected",
          });
          return;
        }

        const iris = readIris(faces[0]);
        const samples = samplesRef.current;
        if (samples) addCalibrationSample(samples, iris);

        const away =
          !samples &&
          isLookingAway(iris, baselineRef.current, thresholdsRef.current);
        updateFace({
          faceCount: 1,
          isLookingAtScreen: !away,
          violationReason: away ? "Looking away from screen" : null,
          iris,
        });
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

          const current = faceRef.current;
          const attentionIssue =
            !current.isLookingAtScreen || current.faceCount !== 1;
          if (found.length === 0 && !attentionIssue) return;

          console.log("POC payload:", {
            ts: Date.now(),
            attention: {
              faceCount: current.faceCount,
              ok: current.isLookingAtScreen,
              reason: current.violationReason,
              iris: current.iris,
              baseline: baselineRef.current,
              thresholds: thresholdsRef.current,
            },
            objects: found.map((p) => ({ class: p.class, score: p.score })),
            imageBase64: captureFrame(video),
          });

          if (found.length > 0) {
            pushLog(
              `Forbidden object: ${found
                .map((p) => `${p.class} (${p.score.toFixed(2)})`)
                .join(", ")}`,
            );
          }
          if (attentionIssue) {
            pushLog(`Attention: ${current.violationReason ?? "Issue"}`);
          }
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
    face,
    baseline,
    thresholds,
    stop,
    startCalibration,
    changeThresholds,
  };
}
