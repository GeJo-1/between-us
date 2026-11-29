"use client";

import {
  Award,
  Clover,
  Flower2,
  HandHeart,
  Heart,
  HeartPulse,
  MoonStar,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  thinking_of_you: Sparkles,
  hug: HandHeart,
  kiss: Heart,
  miss_you: HeartPulse,
  proud_of_you: Award,
  appreciate_you: Flower2,
  good_luck: Clover,
  sleep_well: MoonStar,
  you_got_this: Zap,
};

export function AffectionIcon({
  kind,
  size = 20,
}: {
  kind: string;
  size?: number;
}) {
  const Icon = ICONS[kind];
  if (!Icon) return null;
  return <Icon size={size} strokeWidth={1.8} />;
}