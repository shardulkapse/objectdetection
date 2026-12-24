import type { ReactNode } from "react";

/** The strip at the top of every screen: its name, then the session's key figures. */
export function SheetTitle({
  title,
  fields = [],
}: {
  title: string;
  fields?: { label: string; value: ReactNode }[];
}) {
  return (
    <div className="flex flex-wrap border">
      <h2 className="flex flex-[2_1_300px] items-center bg-sheet px-4 py-2.5 font-condensed text-4xl leading-tight font-bold text-balance text-white">
        {title}
      </h2>
      {fields.map(({ label, value }) => (
        <div key={label} className="flex-[1_1_100px] border-l px-3.5 py-1.5">
          <div className="text-sm text-sheet">{label}</div>
          <div className="font-condensed text-3xl leading-tight font-bold tabular-nums">
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}
