import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlarmClock,
  ArrowLeft,
  Bell,
  ChevronDown,
  CircleDot,
  CircleHelp,
  Ellipsis,
  Gem,
  House,
  Images,
  ListChecks,
  Mail,
  MessageCircle,
  NotebookPen,
  Palette,
  Paperclip,
  Send,
  Smartphone,
  Smile,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { NotesBackdrop } from "@/components/notes/backdrop";

type Item = {
  icon: LucideIcon;
  title: string;
  text: ReactNode;
  href?: string;
};

function Row({ item }: { item: Item }) {
  const Icon = item.icon;

  return (
    <li className="flex items-start gap-3 border-t border-line py-3.5 first:border-t-0">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blush text-plum">
        <Icon size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{item.title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.text}</p>
        {item.href && (
          <Link
            href={item.href}
            className="mt-1.5 inline-block text-sm font-medium text-rose"
          >
            Open
          </Link>
        )}
      </div>
    </li>
  );
}

function Section({
  title,
  hint,
  items,
  open = false,
}: {
  title: string;
  hint: string;
  items: Item[];
  open?: boolean;
}) {
  return (
    <details open={open} className="group paper px-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-display text-xl text-plum">{title}</span>
          <span className="block text-xs text-muted">{hint}</span>
        </span>
        <ChevronDown
          size={18}
          className="shrink-0 text-muted transition group-open:rotate-180"
        />
      </summary>
      <ul className="pb-2">
        {items.map((item) => (
          <Row key={item.title} item={item} />
        ))}
      </ul>
    </details>
  );
}

export default async function GuidePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name");
  const partner = profiles?.find((p) => p.id !== user.id)?.display_name ?? "your person";

  const start: Item[] = [
    {
      icon: Smartphone,
      title: "Put it on your home screen",
      text: (
        <>
          <strong className="font-semibold text-ink">Android:</strong> open the
          site in Chrome, tap the menu, then Install app.{" "}
          <strong className="font-semibold text-ink">iPhone:</strong> open it in
          Safari, tap Share, then Add to Home Screen. It then opens full screen,
          like any other app.
        </>
      ),
        },
    {
      icon: Bell,
      title: "Turn on alerts",
      text: "Tap the bell on Home, then Turn on alerts. On iPhone, open the app from its home-screen icon first, or the button won't appear.",
      href: "/notifications",
    },
    {
      icon: MessageCircle,
      title: "Allow the microphone",
      text: "The first time you record a voice note in Chat, your phone asks for permission. Tap Allow.",
    },
    {
      icon: Palette,
      title: "Pick a look",
      text: "There are five themes. Each of you can choose your own, and it's saved on your phone.",
      href: "/more",
    },
  ];

  const tabs: Item[] = [
    {
      icon: House,
      title: "Home",
      text: `${partner}'s latest mood is the big sphere at the top. Everything below it is for sharing how you are and keeping things together.`,
      href: "/",
    },
    {
      icon: Images,
      title: "Album",
      text: "A shared scrapbook of photos. Add up to six at once with a caption, a category and a place. React, comment, pin a favourite as the photo of the month, and tap Play beside a month to watch it as a slideshow.",
      href: "/album",
    },
    {
      icon: MessageCircle,
      title: "Chat",
      text: `Text, photos and voice notes with ${partner}. Swipe a message right, or double tap it, to reply. Tap it for reactions, and to edit or delete your own. Moods, statuses and signals appear here as coloured cards. Clear hides a message for you only.`,
      href: "/chat",
    },
    {
      icon: NotebookPen,
      title: "Notes",
      text: `Longer notes on stationery you choose. Send one now or schedule it, for example for tomorrow at 6:00 am. Save drafts, or keep a private Notebook that only you can see. You'll see when ${partner} has opened yours.`,
      href: "/notes",
    },
    {
      icon: Ellipsis,
      title: "More",
      text: "Shortcuts to everything else, your theme, and Sign out.",
      href: "/more",
    },
  ];

  const home: Item[] = [
    {
      icon: Bell,
      title: "The bell (top right)",
      text: "Your alerts and what you missed. The number is how many are unread. Inside you can turn alerts on, set quiet hours, and clear the list.",
      href: "/notifications",
    },
    {
      icon: CircleHelp,
      title: "This guide (top left)",
      text: "The button that brought you here.",
    },
    {
      icon: Sun,
      title: "Morning note",
      text: `One short note each per day. Tap "A note from ${partner}" to read theirs, or "Write yours" to leave one. Writing again on the same day replaces your earlier one.`,
    },
    {
      icon: Sparkles,
      title: "Question of the day",
      text: "A new question each day. Answer yours, and you'll see each other's answers once you've both answered. You can edit yours until then.",
      href: "/questions",
    },
    {
      icon: Gem,
      title: "Appreciation Jar",
      text: "Drop in something you appreciate. Draw a slip to read one from the other person. Everything in the jar can be browsed later.",
      href: "/jar",
    },
    {
      icon: ListChecks,
      title: "Bucket List",
      text: "Things you both want to do. Move each one from Planned to In progress to Done, and filter by kind. Done items stay in the list.",
      href: "/bucket",
    },
    {
      icon: Mail,
      title: "Open When Letters",
      text: `Longer letters for a particular moment. ${partner}'s arrive sealed, and the text stays hidden until you tap Open it. A letter set for a date can't be opened early.`,
      href: "/letters",
    },
    {
      icon: Smile,
      title: "How are you feeling?",
      text: `Tap a mood and it's sent straight away. Afterwards you can add your energy and a few words. It shows as the big sphere on ${partner}'s Home and as a card in Chat.`,
    },
    {
      icon: Send,
      title: "Quick signals",
      text: "Small one-tap messages such as Thinking of you or Good luck. They arrive as a card in Chat. No reply needed.",
    },
    {
      icon: CircleDot,
      title: "Where are you at?",
      text: `Tell ${partner} what you're up to, such as Working, Resting or Free to talk, and it clears itself. "Can I call you?" lets you ask without ringing. Only you see how long a status is set for.`,
    },
    {
      icon: AlarmClock,
      title: "Reminders",
      text: "Open the card, tap Add a reminder, and choose a date, an optional time and who it's for. Tick it off when it's done. You'll get an alert when it falls due.",
    },
  ];

  const more: Item[] = [
    {
      icon: Paperclip,
      title: "Links & Files",
      text: "A shelf for links, documents, pictures and notes such as an address or a booking code. Search, filter, and pin the ones you need most.",
      href: "/saved",
    },
    {
      icon: Bell,
      title: "Notifications",
      text: "Turn alerts on for this phone, send a test, hear the chime, set quiet hours and clear your list.",
      href: "/notifications",
    },
    {
      icon: Palette,
      title: "Appearance",
      text: "Choose between Evening, Rosé Letters, Midnight Garden, Sunday Morning and Coastal Daydream.",
      href: "/more",
    },
  ];

  const dots: Item[] = [
    {
      icon: MessageCircle,
      title: "Rose dot on Chat",
      text: "There's something new in the chat, including moods, statuses and signals.",
    },
    {
      icon: NotebookPen,
      title: "Amber dot on Notes",
      text: "You have a note you haven't opened yet. It stays until you open the note itself.",
    },
    {
      icon: Images,
      title: "Teal dot on Album",
      text: "There's a new post. It goes when you open the Album.",
    },
    {
      icon: Bell,
      title: "Number on the bell",
      text: "How many alerts you haven't looked at yet.",
    },
  ];

  return (
    <div className="relative">
      <NotesBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-md px-4 pb-40 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-canvas/75"
        >
          <ArrowLeft size={16} />
          Home
        </Link>

        <header className="chat-header px-5 py-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-canvas/60">
            Where things are
          </p>
          <h1 className="mt-1 font-display text-4xl leading-none text-canvas">
            Guide
          </h1>
          <p className="mt-2.5 text-sm text-canvas/70">
            A quick tour of what everything does. Open a section to read it.
          </p>
        </header>

        <div className="mt-5 flex flex-col gap-4">
          <section className="paper px-5">
            <h2 className="pt-4 font-display text-xl text-plum">Start here</h2>
            <p className="text-xs text-muted">Four things worth doing first.</p>
            <ul className="mt-2 pb-2">
              {start.map((item) => (
                <Row key={item.title} item={item} />
              ))}
            </ul>
          </section>

          <Section
            open
            title="The five tabs"
            hint="The bar along the bottom"
            items={tabs}
          />
          <Section
            title="On Home"
            hint="Every card, top to bottom"
            items={home}
          />
          <Section
            title="In More"
            hint="Shortcuts and settings"
            items={more}
          />
          <Section
            title="The coloured dots"
            hint="What the little markers mean"
            items={dots}
          />
        </div>
      </div>
    </div>
  );
}