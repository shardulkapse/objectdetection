import { Eye, Smartphone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

const CHECKS = [
  { icon: Eye, text: "Looking or turning away from the screen" },
  { icon: Users, text: "Nobody, or more than one person, in view" },
  { icon: Smartphone, text: "A phone, book, laptop or remote in view" },
];

export function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <section className="mx-auto max-w-xl py-10">
      <h2 className="text-3xl font-semibold tracking-tight text-balance">
        Exam proctoring that runs entirely in your browser
      </h2>
      <p className="mt-3 text-muted-foreground">
        During a session, your webcam feed is checked for the things below. At
        the end you get a timeline of every incident.
      </p>

      <ul className="mt-6 space-y-3">
        {CHECKS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3 text-sm">
            <Icon aria-hidden className="size-5 text-muted-foreground" />
            {text}
          </li>
        ))}
      </ul>

      <div className="mt-8 rounded-xl border bg-card p-4 text-sm">
        <h3 className="font-medium">Your privacy</h3>
        <p className="mt-1 text-muted-foreground">
          Video is analysed on this device and never uploaded. Snapshots of
          incidents stay in this tab and are gone when you close or refresh it,
          unless you export them.
        </p>
      </div>

      <Button size="lg" className="mt-6" onClick={onStart}>
        Agree and turn on camera
      </Button>
    </section>
  );
}
