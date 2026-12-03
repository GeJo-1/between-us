"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  Ellipsis,
  House,
  Images,
  MessageCircle,
  NotebookPen,
  type LucideIcon,
} from "lucide-react";
import { ChatUnreadDot } from "@/components/chat/chat-unread-dot";
import { AlbumUnreadDot, NotesUnreadDot } from "@/components/nav-dots";

const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/album", label: "Album", icon: Images },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/more", label: "More", icon: Ellipsis },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="dock fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md md:rounded-t-4xl"
    >
      <ul className="flex items-stretch px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="relative flex h-14 flex-col items-center justify-center rounded-2xl text-[11px] font-medium"
              >
                {active && (
                  <motion.span
                    layoutId="nav-bead"
                    className="dock-bead absolute inset-x-4 inset-y-0.5 rounded-2xl"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <span
                  className={`relative flex flex-col items-center gap-0.5 transition-colors ${
                    active ? "text-dock-on" : "text-dock-ink"
                  }`}
                >
                  <span className="relative">
                    <Icon size={22} strokeWidth={active ? 2 : 1.7} />
                    {href === "/chat" && (
                      <ChatUnreadDot
                        chatPath="/chat"
                        className="absolute -right-1.5 -top-1"
                      />
                    )}
                    {href === "/notes" && <NotesUnreadDot />}
                    {href === "/album" && <AlbumUnreadDot />}
                  </span>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}