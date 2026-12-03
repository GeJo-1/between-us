"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  BUCKET_CATEGORIES,
  BUCKET_STATUSES,
  NOTE_MAX,
  TITLE_MAX,
  bucketCategoryLabel,
  nextStatus,
  type BucketStatus,
} from "@/lib/bucket";

export type BucketItem = {
  id: string;
  title: string;
  note: string | null;
  category: string;
  status: BucketStatus;
  mine: boolean;
  doneWhen: string | null;
  doneBy: string | null;
};

type StatusFilter = "all" | BucketStatus;

const RANK: Record<BucketStatus, number> = { in_progress: 0, planned: 1, done: 2 };

const field =
  "w-full rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose";

export function BucketView({ items }: { items: BucketItem[] }) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("other");
  const [adding, setAdding] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editCategory, setEditCategory] = useState("other");

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doneCount = items.filter((i) => i.status === "done").length;
  const percent = items.length === 0 ? 0 : Math.round((doneCount / items.length) * 100);

  const shown = items
    .filter((i) => (statusFilter === "all" ? true : i.status === statusFilter))
    .filter((i) => (categoryFilter ? i.category === categoryFilter : true))
    .map((item, index) => ({ item, index }))
    .sort((a, b) => RANK[a.item.status] - RANK[b.item.status] || a.index - b.index)
    .map((entry) => entry.item);

  async function add() {
    const text = title.trim();
    if (!text || busy) return;

    setBusy(true);
    setError(null);

    const { error: failed } = await createClient()
      .from("bucket_items")
      .insert({ title: text, note: note.trim() || null, category });

    setBusy(false);

    if (failed) {
      setError("Couldn't add that. Try again in a moment.");
      return;
    }

    setTitle("");
    setNote("");
    setCategory("other");
    setAdding(false);
    router.refresh();
  }

  async function setStatus(id: string, status: BucketStatus) {
    setError(null);
    const { error: failed } = await createClient()
      .from("bucket_items")
      .update({ status })
      .eq("id", id);

    if (failed) {
      setError("Couldn't update that. Try again.");
      return;
    }
    router.refresh();
  }

  function startEdit(item: BucketItem) {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditNote(item.note ?? "");
    setEditCategory(item.category);
    setConfirmId(null);
  }

  async function saveEdit() {
    const text = editTitle.trim();
    if (!editingId || !text || busy) return;

    setBusy(true);
    setError(null);

    const { error: failed } = await createClient()
      .from("bucket_items")
      .update({ title: text, note: editNote.trim() || null, category: editCategory })
      .eq("id", editingId);

    setBusy(false);

    if (failed) {
      setError("Couldn't save that. Try again.");
      return;
    }

    setEditingId(null);
    router.refresh();
  }

  async function remove(id: string) {
    setError(null);
    setConfirmId(null);

    const { error: failed } = await createClient()
      .from("bucket_items")
      .delete()
      .eq("id", id);

    if (failed) {
      setError("Couldn't delete that. Try again.");
      return;
    }
    router.refresh();
  }

  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-xs transition active:scale-95 ${
      selected
        ? "chip-on font-medium"
        : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
    }`;

  const pick = (selected: boolean) =>
    `rounded-full px-3 py-1.5 text-xs ${selected ? "chip-on font-medium" : "well text-plum"}`;

  return (
    <div className="mt-5 flex flex-col gap-5">
      <section className="paper p-5">
        <div className="flex items-end justify-between gap-3">
          <p className="font-display text-3xl text-plum">
            {doneCount}
            <span className="text-xl text-muted"> of {items.length} done</span>
          </p>
          <span className="text-sm text-muted">{percent}%</span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-rose transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>

        {adding ? (
          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={TITLE_MAX}
              placeholder="Something we want to do..."
              className={field}
            />
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={NOTE_MAX}
              rows={2}
              placeholder="A note (optional)"
              className={`${field} resize-none`}
            />
            <div className="flex flex-wrap gap-1.5">
              {BUCKET_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  className={pick(category === c.key)}
                >
                  {c.label}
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
                className="rounded-full px-4 py-2.5 text-sm text-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !title.trim()}
                onClick={() => void add()}
                className="chip-on rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
              >
                {busy ? "Adding..." : "Add to the list"}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="chip-on mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium"
          >
            <Plus size={16} />
            Add something
          </button>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-rose">
            {error}
          </p>
        )}
      </section>

      {items.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
            <button type="button" onClick={() => setStatusFilter("all")} className={chip(statusFilter === "all")}>
              All
            </button>
            {BUCKET_STATUSES.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={chip(statusFilter === s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
            <button type="button" onClick={() => setCategoryFilter(null)} className={chip(categoryFilter === null)}>
              Every kind
            </button>
            {BUCKET_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategoryFilter((cur) => (cur === c.key ? null : c.key))}
                className={chip(categoryFilter === c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-6 text-center">
          <p className="font-display text-3xl text-canvas">Nothing here yet.</p>
          <p className="mx-auto mt-2 max-w-xs text-sm text-canvas/65">
            What&apos;s something you&apos;d love to experience together?
          </p>
        </div>
      ) : shown.length === 0 ? (
        <p className="text-center text-sm text-canvas/70">Nothing matches that filter.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((item) => {
            const done = item.status === "done";

            if (editingId === item.id) {
              return (
                <li key={item.id} className="paper flex flex-col gap-3 p-4">
                  <input
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    maxLength={TITLE_MAX}
                    className={field}
                  />
                  <textarea
                    value={editNote}
                    onChange={(event) => setEditNote(event.target.value)}
                    maxLength={NOTE_MAX}
                    rows={2}
                    placeholder="A note (optional)"
                    className={`${field} resize-none`}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {BUCKET_CATEGORIES.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setEditCategory(c.key)}
                        className={pick(editCategory === c.key)}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-full px-4 py-2 text-sm text-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busy || !editTitle.trim()}
                      onClick={() => void saveEdit()}
                      className="chip-on rounded-full px-5 py-2 text-sm font-medium disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </li>
              );
            }

            return (
              <li key={item.id} className={`paper flex items-start gap-3 p-4 ${done ? "opacity-80" : ""}`}>
                <button
                  type="button"
                  aria-label={done ? `Mark "${item.title}" as not done` : `Mark "${item.title}" as done`}
                  onClick={() => void setStatus(item.id, done ? "planned" : "done")}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition active:scale-90 ${
                    done ? "bg-rose text-cream" : "well text-transparent"
                  }`}
                >
                  <Check size={15} strokeWidth={3} />
                </button>

                <div className="min-w-0 flex-1">
                  <p className={`wrap-break-word text-base text-ink ${done ? "line-through opacity-70" : ""}`}>
                    {item.title}
                  </p>
                  {item.note && (
                    <p className="mt-0.5 whitespace-pre-wrap wrap-break-word text-sm text-muted">
                      {item.note}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      aria-label="Change status"
                      onClick={() => void setStatus(item.id, nextStatus(item.status))}
                      className={`rounded-full px-2.5 py-1 ${
                        item.status === "in_progress" ? "chip-on" : "well text-plum"
                      }`}
                    >
                      {BUCKET_STATUSES.find((s) => s.key === item.status)?.label}
                    </button>
                    <span className="text-muted">{bucketCategoryLabel(item.category)}</span>
                    {done && item.doneWhen && (
                      <span className="text-muted">
                        · Done {item.doneWhen}
                        {item.doneBy ? ` by ${item.doneBy}` : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 text-muted">
                  <button
                    type="button"
                    aria-label="Edit"
                    onClick={() => startEdit(item)}
                    className="p-1.5 active:scale-90"
                  >
                    <Pencil size={15} />
                  </button>
                  {item.mine &&
                    (confirmId === item.id ? (
                      <button
                        type="button"
                        onClick={() => void remove(item.id)}
                        className="chip-on rounded-full px-2.5 py-1 text-xs font-medium"
                      >
                        Delete?
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label="Delete"
                        onClick={() => setConfirmId(item.id)}
                        className="p-1.5 active:scale-90"
                      >
                        <Trash2 size={15} />
                      </button>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}