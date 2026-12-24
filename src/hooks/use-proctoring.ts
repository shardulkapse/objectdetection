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
  | "Idle"
  | "Loading models"
  | "Starting camera"
  | "Ready"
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

export const VIDEO_WIDTH = 640;
export const VIDEO_HEIGHT = 420;
const VIDEO_FPS = 12;

const DETECT_INTERVAL = 900; // ms

/** Incident labels by COCO-SSD class; other classes are ignored. */
const OBJECT_LABELS: Record<string, string> = {
  book: "Book in view",
  "cell phone": "Phone in view",
  laptop: "Laptop in view",
  remote: "Remote in view",
};
const NOBODY = "Nobody in view";
const EXTRA_PERSON = "Another person in view";

/** Which of the live checks pass, judged by the incidents still going on. */
export const readChecks = (incidents: Incident[]) => {
  const open = incidents.filter((i) => i.end === null).map((i) => i.label);
  const isObject = (label: string) =>
    Object.values(OBJECT_LABELS).includes(label);
  return {
    // With nobody in view there are no eyes on the screen either.
    eyes: open.every((l) => isObject(l) || l === EXTRA_PERSON),
    people: !open.includes(NOBODY) && !open.includes(EXTRA_PERSON),
    objects: !open.some(isObject),
  };
};
const CALIBRATION_SAMPLES = 30;

const NO_FACE: FaceInfo = {
  faceCount: 0,
  violationReason: null,
  gaze: DEFAULT_BASELINE,
};

const captureFrame = (video: HTMLVideoElement) => {
  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  canvas.getContext("2d")?.drawImage(video, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  return canvas.toDataURL("image/jpeg", 0.86);
};

const startError = (e: unknown) => {
  switch (e instanceof DOMException ? e.name : "") {
    case "NotAllowedError":
      return "Camera access is blocked. Allow it in your browser's site settings, then try again.";
    case "NotFoundError":
      return "No camera was found. Connect one, then try again.";
    case "NotReadableError":
      return "The camera is in use by another app. Close it, then try again.";
    default:
      return "The detection models or camera failed to start. Check your connection, then try again.";
  }
};

export function useProctoring(videoRef: RefObject<HTMLVideoElement | null>) {
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState<Status>("Idle");
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [face, setFace] = useState(NO_FACE);
  const [baseline, setBaseline] = useState(DEFAULT_BASELINE);
  const [calibrationProgress, setCalibrationProgress] = useState(0);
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
  const recordingRef = useRef(false); // true once the first calibration is done

  const start = () => {
    recordingRef.current = false;
    setError(null);
    setStartedAt(null);
    setEndedAt(null);
    setIncidents([]);
    setFace(NO_FACE);
    setStatus("Loading models");
    setActive(true);
  };

  /** Ends the session; `notice` explains an end the user did not ask for. */
  const stop = useCallback((notice: string | null = null) => {
    setError(notice);
    setEndedAt(Date.now());
    setStatus("Stopped");
    setActive(false);
  }, []);

  useEffect(() => {
    if (!active) return;

    let ended = false;
    let frame = 0;
    let detectTimer = 0;
    let stream: MediaStream | null = null;
    const tracker = new IncidentTracker();

    const fail = (message: string) => {
      setError(message);
      setStatus("Error");
      setActive(false);
    };

    const addCalibrationSample = (samples: Gaze[], gaze: Gaze) => {
      samples.push(gaze);
      setCalibrationProgress(samples.length / CALIBRATION_SAMPLES);
      if (samples.length < CALIBRATION_SAMPLES) return;

      const result = medianGaze(samples);
      samplesRef.current = null;
      baselineRef.current = result;
      setBaseline(result);
      if (!recordingRef.current) {
        recordingRef.current = true;
        setStartedAt(Date.now());
      }
      setStatus("Running");
    };

    const run = async () => {
      const { objects, faceMesh } = await loadModels();
      if (ended) return;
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
      // Without this the last frame would stay on screen and keep passing the checks.
      camera.getVideoTracks()[0].onended = () => {
        if (ended) return;
        if (recordingRef.current) {
          stop("The camera was disconnected, so the session ended early.");
        } else {
          fail("The camera was disconnected. Reconnect it, then try again.");
        }
      };

      const video = videoRef.current;
      if (!video) throw new Error("videoRef not ready");
      video.srcObject = camera;
      await video.play();
      if (ended) return;
      setStatus("Ready");

      const report = (source: string, sightings: Sighting[]) => {
        if (!recordingRef.current) return;
        tracker.update(source, sightings, Date.now(), () =>
          captureFrame(video),
        );
        setIncidents(tracker.incidents);
      };

      faceMesh.onResults((results) => {
        if (ended) return;
        const faces = results.multiFaceLandmarks ?? [];
        const delay = thresholdsRef.current.awayDelay * 1000;

        if (faces.length !== 1) {
          const violationReason =
            faces.length === 0 ? NOBODY : EXTRA_PERSON;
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
            (p) => p.class in OBJECT_LABELS && p.score > 0.6,
          );
          if (ended) return;
          report(
            "object",
            found.map((p) => ({
              key: p.class,
              label: OBJECT_LABELS[p.class],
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
      fail(startError(e));
    });

    return () => {
      ended = true;
      cancelAnimationFrame(frame);
      window.clearInterval(detectTimer);
      stream?.getTracks().forEach((t) => t.stop());
      samplesRef.current = null;
      tracker.finish();
      setIncidents(tracker.incidents);
    };
  }, [active, stop, videoRef]);

  const startCalibration = () => {
    samplesRef.current = [];
    setCalibrationProgress(0);
    setStatus("Calibrating");
  };

  const cancelCalibration = () => {
    samplesRef.current = null;
    setStatus(recordingRef.current ? "Running" : "Ready");
  };

  const changeThresholds = (next: Thresholds) => {
    thresholdsRef.current = next;
    setThresholds(next);
  };

  return {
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
  };
}
