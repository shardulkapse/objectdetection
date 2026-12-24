# Webcam Proctoring Demo

An exam proctoring demo that runs entirely in the browser. It watches the webcam during a session and gives you a timeline of incidents at the end. There is no backend: video is analysed on the device and never uploaded.

**Live demo:** [objectdetection-six.vercel.app](https://objectdetection-six.vercel.app)

![A running session with an open incident](docs/live.jpg)

![The summary, with a bubble filled in wherever something was flagged](docs/summary.jpg)

## What it flags

| Incident | When it counts |
| --- | --- |
| Looking away from the screen, or eyes closed | After 1.5 seconds |
| Head turned more than 20° | After 1.5 seconds |
| No face in view | After 1.5 seconds |
| More than one face in view | Immediately |
| Phone, book, laptop or remote in view | Immediately, checked every 0.9 seconds |

If the same problem returns within 2 seconds, it stays one incident. The delay, the head angle and the gaze sensitivity can be changed in the debug panel during a session.

## Run it

You need Node.js 22.18 or newer (the tests run TypeScript directly) and a webcam.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. Browsers only allow camera access on `localhost` or over HTTPS.

```bash
npm test        # gaze, incident and summary logic
npm run lint
npm run build
```

## How it works

- **Gaze and head angle:** [MediaPipe Face Mesh](https://www.npmjs.com/package/@mediapipe/face_mesh) finds the face landmarks. `src/lib/gaze.ts` turns them into iris positions, eye opening and head angles, and compares those with a baseline recorded while you look at a dot.
- **Objects:** [COCO-SSD](https://www.npmjs.com/package/@tensorflow-models/coco-ssd) on TensorFlow.js looks for forbidden objects.
- **Incidents:** `src/lib/incidents.ts` groups repeated readings into incidents with a start, an end and a snapshot.
- **Session:** `src/hooks/use-proctoring.ts` runs the camera, the models and the calibration. The screens are in `src/components`.

The Face Mesh files are copied from `node_modules` to `public/face_mesh` when you run `npm install`. The COCO-SSD model is downloaded from Google's servers, so loading it needs an internet connection.

## Limits

- This is a demo, not a tool for real exams. Its thresholds have not been validated across different people, cameras or lighting, and it will make mistakes in both directions.
- Everything happens on the test-taker's own device, so they could tamper with it.
- Incidents are kept in memory. Refreshing or closing the tab discards them unless you export the session as JSON.
