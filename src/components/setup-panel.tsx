import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Status } from "@/hooks/use-proctoring";

export function SetupPanel({
  status,
  error,
  faceCount,
  onCalibrate,
  onRetry,
}: {
  status: Status;
  error: string | null;
  faceCount: number;
  onCalibrate: () => void;
  onRetry: () => void;
}) {
  if (status === "Error") {
    return (
      <div role="alert">
        <h2 className="text-lg font-semibold">Could not start</h2>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <Button className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  const modelsLoaded = status !== "Loading models";
  const cameraOn = modelsLoaded && status !== "Starting camera";
  const steps = [
    { label: "Load detection models", done: modelsLoaded },
    { label: "Turn on camera", done: cameraOn },
    {
      label:
        faceCount > 1
          ? "Only one person may be in view"
          : "Find your face in the picture",
      done: cameraOn && faceCount === 1,
    },
  ];
  const current = steps.findIndex((s) => !s.done);

  return (
    <div>
      <h2 className="text-lg font-semibold">Get ready</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Sit facing the screen with light on your face.
      </p>

      <ol className="mt-4 space-y-3 text-sm">
        {steps.map(({ label, done }, i) => (
          <li
            key={i}
            className={`flex items-center gap-3 ${done || i === current ? "" : "text-muted-foreground"}`}
          >
            {done ? (
              <Check aria-label="Done" className="size-4 text-emerald-400" />
            ) : i === current ? (
              <Loader2
                aria-label="In progress"
                className="size-4 motion-safe:animate-spin"
              />
            ) : (
              <span className="size-4" />
            )}
            {label}
          </li>
        ))}
      </ol>

      <p className="mt-6 text-sm text-muted-foreground">
        Next, look at a dot in the middle of the screen for a few seconds. The
        session starts right after.
      </p>
      <Button className="mt-4" disabled={current !== -1} onClick={onCalibrate}>
        Calibrate and start
      </Button>
    </div>
  );
}
