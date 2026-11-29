"use client";

import {
  BellOff,
  CloudRain,
  Footprints,
  Hourglass,
  Laptop,
  Moon,
  PhoneCall,
  Sofa,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  free_to_talk: PhoneCall,
  working: Laptop,
  busy: Hourglass,
  resting: Sofa,
  out_and_about: Footprints,
  quiet_time: BellOff,
  long_day: CloudRain,
  going_to_sleep: Moon,
};

export function StatusIcon({
  status,
  size = 20,
}: {
  status: string;
  size?: number;
}) {
  const Icon = ICONS[status];
  if (!Icon) return null;
  return <Icon size={size} strokeWidth={1.8} />;
}