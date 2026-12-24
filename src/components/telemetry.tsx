import type { FaceInfo } from "@/hooks/use-proctoring";
import type { Gaze } from "@/lib/gaze";

const position = (x: number, y: number) => `${x.toFixed(2)}, ${y.toFixed(2)}`;

const ROWS: { label: string; read: (gaze: Gaze) => string }[] = [
  { label: "Iris, left (x, y)", read: (g) => position(g.leftX, g.leftY) },
  { label: "Iris, right (x, y)", read: (g) => position(g.rightX, g.rightY) },
  {
    label: "Head (yaw, pitch)",
    read: (g) => `${g.yaw.toFixed(0)}°, ${g.pitch.toFixed(0)}°`,
  },
  { label: "Eye opening", read: (g) => g.openness.toFixed(2) },
];

export function Telemetry({
  face: { gaze, violationReason },
  baseline,
}: {
  face: FaceInfo;
  baseline: Gaze;
}) {
  return (
    <div>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-muted-foreground">
          <tr>
            <th className="py-1 font-medium">Reading</th>
            <th className="font-medium">Now</th>
            <th className="font-medium">Baseline</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(({ label, read }) => (
            <tr key={label} className="border-t">
              <td className="py-1.5">{label}</td>
              <td>{read(gaze)}</td>
              <td>{read(baseline)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-muted-foreground">
        This frame: {violationReason ?? "OK"}
      </p>
    </div>
  );
}
