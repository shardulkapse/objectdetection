import { Button } from "@/components/ui/button";

// Defined once so React does not call it again on every render.
const openModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

export function CalibrationOverlay({
  progress,
  faceCount,
  onCancel,
}: {
  /** 0..1 */
  progress: number;
  faceCount: number;
  onCancel: () => void;
}) {
  return (
    <dialog
      ref={openModal}
      onCancel={onCancel}
      aria-labelledby="calibration-title"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-background text-foreground"
    >
      <span className="absolute top-1/2 left-1/2 size-5 -translate-1/2 rounded-full bg-primary ring-8 ring-primary/25 motion-safe:animate-pulse" />

      <div className="absolute inset-x-0 top-1/2 mt-16 flex flex-col items-center gap-4 px-5 text-center">
        <h2 id="calibration-title" className="text-lg font-semibold">
          Look at the dot and keep still
        </h2>
        <progress
          value={progress}
          aria-label="Calibration progress"
          className="h-1.5 w-56 appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
        />
        <p role="status" className="h-5 text-sm text-muted-foreground">
          {faceCount === 0 && "Paused: your face is not visible."}
          {faceCount > 1 && "Paused: only one person may be in view."}
        </p>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
