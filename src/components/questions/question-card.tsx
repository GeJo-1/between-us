import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

type Props = {
  text: string;
  category: string | null;
  state: "open" | "waiting" | "revealed";
  partnerAnswered: boolean;
  partnerName: string;
};

export function QuestionCard({
  text,
  category,
  state,
  partnerAnswered,
  partnerName,
}: Props) {
  let status = "Tap to answer";
  if (state === "open" && partnerAnswered) {
    status = `${partnerName} has answered. Your turn`;
  } else if (state === "waiting") {
    status = `Waiting for ${partnerName}`;
  } else if (state === "revealed") {
    status = "Both answered. See the answers";
  }

  return (
    <Link
      href="/questions"
      className="card-spotlight block p-6 transition active:scale-[0.98]"
    >
      <div className="relative flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-cream/75">
          <Sparkles size={13} />
          Question of the day
        </span>
        {category && (
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] text-cream ring-1 ring-white/20">
            {category}
          </span>
        )}
      </div>

      <p className="relative mt-4 font-display text-[1.7rem] leading-snug">
        {text}
      </p>

      <span
        className={`relative mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
          state === "open"
            ? "bg-cream font-medium text-plum"
            : "bg-white/15 text-cream ring-1 ring-white/20"
        }`}
      >
        {status}
        <ArrowRight size={15} />
      </span>
    </Link>
  );
}