import {
  Frown,
  Heart,
  Laugh,
  PartyPopper,
  ThumbsUp,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
  heart: { icon: Heart, tone: "#e0607a" },
  laugh: { icon: Laugh, tone: "#d99a2b" },
  like: { icon: ThumbsUp, tone: "#5f86c4" },
  cheer: { icon: PartyPopper, tone: "#8a6cc4" },
  sad: { icon: Frown, tone: "#4f8ac7" },
};

export function ReactionIcon({
  kind,
  size = 16,
}: {
  kind: string;
  size?: number;
}) {
  const entry = ICONS[kind];
  if (!entry) return null;
  const Icon = entry.icon;

  return (
    <Icon
      size={size}
      strokeWidth={2}
      style={{ color: entry.tone }}
      fill={kind === "heart" ? "currentColor" : "none"}
    />
  );
}