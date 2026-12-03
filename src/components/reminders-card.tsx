"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import {
  addReminder,
  deleteReminder,
  setReminderDone,
} from "@/app/reminder-actions";

export type ReminderItem = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  audience: "creator" | "partner" | "both";
  mine: boolean;
};

type Props = {
  partnerName: string;
  today: string;
  items: ReminderItem[];
};

const AUDIENCES = [
  { key: "me", label: "Me" },
  { key: "them", label: "Them" },
  { key: "both", label: "Both" },
] as const;

function addDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function whenLabel(date: string, time: string | null, today: string) {
  let day: string;
  if (date === today) day = "Today";
  else if (date === addDay(today)) day = "Tomorrow";
  else {
    day = new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(`${date}T00:00:00Z`));
  }

  if (!time) return day;

  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${day}, ${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function forLabel(item: ReminderItem, partnerName: string) {
  if (item.audience === "both") return "Both of us";
  const forCreator = item.audience === "creator";
  const forMe = forCreator === item.mine;
  return forMe ? "For you" : `For ${partnerName}`;
}

export function RemindersCard({ partnerName, today, items }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [gone, setGone] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [audience, setAudience] = useState<"me" | "them" | "both">("both");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const visible = items.filter((item) => !gone.includes(item.id));

  function tick(id: string) {
    setGone((list) => [...list, id]);
    startTransition(async () => {
      const result = await setReminderDone(id, true);
      if ("error" in result) {
        setGone((list) => list.filter((x) => x !== id));
        setError(result.error);
      }
    });
  }

  function remove(id: string) {
    setGone((list) => [...list, id]);
    startTransition(async () => {
      const result = await deleteReminder(id);
      if ("error" in result) {
        setGone((list) => list.filter((x) => x !== id));
        setError(result.error);
      }
    });
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await addReminder({ title, date, time, audience });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setTitle("");
      setTime("");
      setDate(today);
      setAdding(false);
    });
  }

  return (
    <section className="card-pad px-5 pb-5 pt-8">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="flex items-center gap-2.5">
          <h2 className="font-display text-2xl text-plum">Reminders</h2>
          {visible.length > 0 && (
            <span className="chip-on rounded-full px-2 py-0.5 text-xs font-medium">
              {visible.length}
            </span>
          )}
        </span>
        <motion.span
          animate={{ rotate: expanded ? 180 : 0 }}
          className="text-muted"
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="overflow-hidden"
          >
            <ul className="mt-4 flex flex-col gap-3">
              {visible.length === 0 && (
                <li className="text-sm text-muted">
                  Nothing coming up. Add something you don&apos;t want to forget.
                </li>
              )}

              {visible.map((item) => {
                const overdue = item.date < today;
                return (
                  <li
                    key={item.id}
                    className="flex items-start gap-3 border-b border-dashed border-line pb-3 last:border-0 last:pb-0"
                  >
                    <button
                      type="button"
                      aria-label={`Mark "${item.title}" done`}
                      onClick={() => tick(item.id)}
                      className="well mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-rose active:scale-90"
                    >
                      <Check size={14} strokeWidth={3} className="opacity-40" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="wrap-break-word text-sm text-ink">{item.title}</p>
                      <p
                        className={`text-xs ${overdue ? "text-rose" : "text-muted"}`}
                      >
                        {overdue ? "Overdue, " : ""}
                        {whenLabel(item.date, item.time, today)} ·{" "}
                        {forLabel(item, partnerName)}
                      </p>
                    </div>
                    {item.mine && (
                      <button
                        type="button"
                        aria-label={`Delete "${item.title}"`}
                        onClick={() => remove(item.id)}
                        className="mt-0.5 text-muted active:scale-90"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            {adding ? (
              <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                  placeholder="What should we remember?"
                  className="w-full rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose"
                />

                <div className="flex gap-2">
                  <input
                    type="date"
                    value={date}
                    min={today}
                    onChange={(event) => setDate(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose"
                  />
                  <input
                    type="time"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                    aria-label="Time (optional)"
                    className="min-w-0 flex-1 rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">For</span>
                  {AUDIENCES.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setAudience(option.key)}
                      className={`rounded-full px-3.5 py-1.5 text-xs ${
                        audience === option.key ? "chip-on font-medium" : "well text-plum"
                      }`}
                    >
                      {option.key === "them" ? partnerName : option.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(false);
                      setError(null);
                    }}
                    className="rounded-full px-3 py-2 text-sm text-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={pending || !title.trim()}
                    className="chip-on rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50"
                  >
                    {pending ? "Saving..." : "Add reminder"}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="mt-5 flex items-center gap-2 text-sm text-plum"
              >
                <Plus size={16} />
                Add a reminder
              </button>
            )}

            {error && (
              <p role="alert" className="mt-3 text-sm text-rose">
                {error}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}