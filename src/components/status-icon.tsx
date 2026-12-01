"use client";

import {
  BellOff,
  Briefcase,
  CloudRain,
  Footprints,
  Hourglass,
  House,
  Laptop,
  Moon,
  Navigation,
  PhoneCall,
  PhoneIncoming,
  Sofa,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  free_to_talk: PhoneCall,
  can_i_call_you: PhoneIncoming,
  heading_home: Navigation,
  got_home_safely: House,
  got_to_work: Briefcase,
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