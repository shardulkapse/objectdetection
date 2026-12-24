import * as cocoSsd from "@tensorflow-models/coco-ssd";
import "@tensorflow/tfjs";
import type { FaceMesh, FaceMeshConfig } from "@mediapipe/face_mesh";

type FaceMeshConstructor = new (config: FaceMeshConfig) => FaceMesh;

export type Models = { objects: cocoSsd.ObjectDetection; faceMesh: FaceMesh };

const loadFaceMesh = async () => {
  // Depending on the bundler, this script exports FaceMesh or sets it on window.
  const mod = (await import("@mediapipe/face_mesh")) as unknown as {
    FaceMesh?: FaceMeshConstructor;
    default?: { FaceMesh?: FaceMeshConstructor };
  };
  const FaceMeshCtor =
    mod.FaceMesh ??
    mod.default?.FaceMesh ??
    (window as unknown as { FaceMesh?: FaceMeshConstructor }).FaceMesh;
  if (!FaceMeshCtor) throw new Error("FaceMesh constructor not found");

  // Copied out of node_modules by the postinstall script.
  const faceMesh = new FaceMeshCtor({
    locateFile: (file) => `/face_mesh/${file}`,
  });
  faceMesh.setOptions({
    refineLandmarks: true, // required for the iris landmarks
    maxNumFaces: 2,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  await faceMesh.initialize();
  return faceMesh;
};

let models: Promise<Models> | null = null;

/** Loads the models once per page; a failed load can be retried. */
export const loadModels = () => {
  models ??= (async () => ({
    objects: await cocoSsd.load({ base: "lite_mobilenet_v2" }),
    faceMesh: await loadFaceMesh(),
  }))().catch((e) => {
    models = null;
    throw e;
  });
  return models;
};
