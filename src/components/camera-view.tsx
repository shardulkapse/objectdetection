import type { RefObject } from "react";
import { VIDEO_HEIGHT, VIDEO_WIDTH } from "@/hooks/use-proctoring";

export function CameraView({
  videoRef,
  state,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Shown under the video while a session is running. */
  state: { ok: boolean; text: string } | null;
}) {
  return (
    <div>
      <video
        ref={videoRef}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        className="h-auto w-full border border-foreground bg-muted"
        playsInline
        muted
      />
      {state && (
        <div
          role="status"
          className={`mt-3.5 flex items-center gap-3.5 border border-foreground px-4 py-2.5 font-condensed text-[28px] leading-tight font-bold ${state.ok ? "" : "bg-foreground text-background"}`}
        >
          <span
            className={`size-4.5 shrink-0 rounded-full border-2 border-current ${state.ok ? "" : "bg-current"}`}
          />
          {state.text}
        </div>
      )}
    </div>
  );
}
