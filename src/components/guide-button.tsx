import Link from "next/link";
import { CircleHelp } from "lucide-react";

export function GuideButton() {
  return (
    <Link
      href="/guide"
      aria-label="Open the guide"
      className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))] z-20 flex h-11 w-11 items-center justify-center rounded-full bg-canvas/10 text-canvas ring-1 ring-canvas/20 transition active:scale-90"
    >
      <CircleHelp size={19} />
    </Link>
  );
}