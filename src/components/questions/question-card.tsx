import Link from "next/link";
import { ChevronRight, Sparkles } from "lucide-react";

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
    status = `${partnerName} has answered. Your turn.`;
  } else if (state === "waiting") {
    status = `Waiting for ${partnerName}`;
  } else if (state === "revealed") {
    status = "Both answered. See the answers";
  }

  return (
    <Link
      href="/questions"
      className="paper block p-5 transition active:scale-[0.98]"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted">
          <Sparkles size={13} />
          Question of the day
        </span>
        {category && (
          <span className="well rounded-full px-2.5 py-0.5 text-[11px] text-plum">
            {category}
          </span>
        )}
      </div>

      <p className="mt-3 font-display text-2xl leading-snug text-plum">{text}</p>

      <p
        className={`mt-3 flex items-center gap-1 text-sm ${
          state === "open" ? "text-rose" : "text-ink"
        }`}
      >
        {status}
        <ChevronRight size={15} />
      </p>
    </Link>
  );
}