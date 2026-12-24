import { Check, Loader2 } from "lucide-react";
import { Bubble } from "@/components/bubble";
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
        <h3 className="text-lg font-semibold">The session could not start</h3>
        <p className="mt-1">{error}</p>
        <Button className="mt-5" onClick={onRetry}>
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
      <h3 className="mb-2.5 text-lg font-semibold">
        Sit facing the screen with light on your face
      </h3>

      <ol className="divide-y border-y">
        {steps.map(({ label, done }, i) => (
          <li
            key={i}
            className={`flex items-center gap-3 px-1 py-3 ${done || i === current ? "" : "text-muted-foreground"}`}
          >
            <span className="flex-1">{label}</span>
            {done && <span className="sr-only">Done</span>}
            {i === current && <span className="sr-only">In progress</span>}
            <Bubble filled={done}>
              {done && <Check className="size-4" />}
              {i === current && (
                <Loader2 className="size-4 motion-safe:animate-spin" />
              )}
            </Bubble>
          </li>
        ))}
      </ol>

      <p className="mt-5">
        Next, look at a dot in the middle of the screen for a few seconds. The
        session starts right after.
      </p>
      <Button className="mt-5" disabled={current !== -1} onClick={onCalibrate}>
        Calibrate and start
      </Button>
    </div>
  );
}
