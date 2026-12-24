import { Eye, Smartphone, Users } from "lucide-react";
import { SheetTitle } from "@/components/sheet-title";
import { Button } from "@/components/ui/button";

const CHECKS = [
  { icon: Eye, text: "Looking or turning away from the screen" },
  { icon: Users, text: "Nobody, or more than one person, in view" },
  { icon: Smartphone, text: "A phone, book, laptop or remote in view" },
];

export function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <section className="mx-auto max-w-4xl space-y-7">
      <SheetTitle title="Exam proctoring that runs entirely in your browser" />

      <p className="max-w-prose text-lg">
        During a session, your webcam feed is checked for the things below. At
        the end you get a sheet with every incident marked on it.
      </p>

      <div className="grid gap-7 md:grid-cols-2">
        <div>
          <h3 className="mb-2.5 text-lg font-semibold">What gets marked</h3>
          <ul className="divide-y border-y">
            {CHECKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 px-1 py-3">
                <Icon aria-hidden className="size-5 shrink-0 text-sheet" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-muted p-5">
          <h3 className="mb-2.5 text-lg font-semibold">Your privacy</h3>
          <p>
            Video is analysed on this device and never uploaded. Snapshots of
            incidents stay in this tab and are gone when you close or refresh
            it, unless you export them.
          </p>
        </div>
      </div>

      <Button onClick={onStart}>Agree and turn on camera</Button>
    </section>
  );
}
