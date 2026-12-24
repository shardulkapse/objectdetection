import type { RefObject } from "react";
import { VIDEO_HEIGHT, VIDEO_WIDTH } from "@/hooks/use-proctoring";

export function CameraView({
  videoRef,
  state,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Shown over the video while a session is running. */
  state: { ok: boolean; text: string } | null;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-black">
      <video
        ref={videoRef}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        className="h-auto w-full"
        playsInline
        muted
      />
      {state && (
        <div
          role="status"
          className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-sm font-medium"
        >
          <span
            className={`size-2.5 rounded-full ${state.ok ? "bg-emerald-400" : "bg-rose-400"}`}
          />
          {state.text}
        </div>
      )}
    </div>
  );
}
