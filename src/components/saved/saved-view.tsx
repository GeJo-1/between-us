"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Check,
  Copy,
  Download,
  ExternalLink,
  File as FileGeneric,
  FileSpreadsheet,
  FileText,
  Image as ImageGlyph,
  Link2,
  Pin,
  Presentation,
  Search,
  StickyNote,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/chat-media";
import {
  downloadSaved,
  removeSaved,
  uploadSaved,
  useSavedUrl,
} from "@/lib/saved-files";
import {
  BODY_MAX,
  FILE_ACCEPT,
  FILE_TYPES,
  MAX_FILE_BYTES,
  SAVED_CATEGORIES,
  TITLE_MAX,
  categoryLabel,
  domainOf,
  extOf,
  fileKind,
  formatSize,
  normalizeUrl,
  type FileKind,
} from "@/lib/saved";

export type SavedItem = {
  id: string;
  kind: "link" | "file" | "text";
  title: string;
  url: string | null;
  body: string | null;
  category: string;
  pinned: boolean;
  mine: boolean;
  who: string;
  when: string;
  filePath: string | null;
  fileName: string | null;
  fileSize: number | null;
  fileType: string | null;
};

type Mode = "link" | "file" | "text";
type TypeFilter = "all" | Mode;

const FILE_ICONS: Record<FileKind, LucideIcon> = {
  image: ImageGlyph,
  pdf: FileText,
  doc: FileText,
  sheet: FileSpreadsheet,
  slides: Presentation,
  text: FileText,
  zip: Archive,
  file: FileGeneric,
};

const ACCENT: Record<Mode, string> = {
  link: "var(--rose)",
  file: "var(--plum)",
  text: "var(--gold)",
};

const field =
  "w-full rounded-xl bg-transparent p-2.5 text-sm text-ink outline-none ring-1 ring-line focus:ring-rose";

function Thumb({ path }: { path: string }) {
  const url = useSavedUrl(path);

  return (
    <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/10">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" draggable={false} className="h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 animate-pulse bg-black/10" />
      )}
    </span>
  );
}

export function SavedView({ items }: { items: SavedItem[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode | null>(null);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("other");
  const [file, setFile] = useState<File | null>(null);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const shown = items
    .filter((i) => (typeFilter === "all" ? true : i.kind === typeFilter))
    .filter((i) => (categoryFilter ? i.category === categoryFilter : true))
    .filter((i) =>
      q ? [i.title, i.body, i.url, i.fileName].some((v) => v?.toLowerCase().includes(q)) : true
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  function reset() {
    setMode(null);
    setUrl("");
    setTitle("");
    setBody("");
    setCategory("other");
    setFile(null);
    setError(null);
  }

  function open(next: Mode) {
    if (mode === next) {
      reset();
      return;
    }
    reset();
    setMode(next);
  }

  async function submit() {
    if (busy || !mode) return;
    setError(null);

    const name = title.trim();
    const text = body.trim();
    let cleanUrl: string | null = null;

    if (mode === "link") {
      cleanUrl = normalizeUrl(url);
      if (!cleanUrl) {
        setError("That doesn't look like a web address.");
        return;
      }
    }

    if (mode === "text" && (!name || !text)) {
      setError("Give it a title and some text.");
      return;
    }

    if (mode === "file") {
      if (!file) {
        setError("Choose a file first.");
        return;
      }
      const isImage = file.type.startsWith("image/");
      if (!isImage && !FILE_TYPES[extOf(file.name)]) {
        setError("That file type isn't supported.");
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError("Files can be up to 10 MB.");
        return;
      }
    }

    setBusy(true);

    const supabase = createClient();
    let uploaded: string | null = null;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");

      const row: Record<string, unknown> = {
        kind: mode,
        category,
        body: text || null,
      };

      if (mode === "link" && cleanUrl) {
        row.url = cleanUrl;
        row.title = name || domainOf(cleanUrl);
      }

      if (mode === "text") {
        row.title = name;
      }

      if (mode === "file" && file) {
        const base = file.name.replace(/\.[^.]+$/, "") || "file";
        let blob: Blob = file;
        let storedName = file.name;
        let ext = extOf(file.name);
        let contentType = FILE_TYPES[ext] ?? "application/octet-stream";

        if (file.type.startsWith("image/")) {
          const shrunk = await compressImage(file, 2000);
          blob = shrunk.blob;
          storedName = `${base}.jpg`;
          ext = "jpg";
          contentType = "image/jpeg";
        }

        uploaded = await uploadSaved(blob, user.id, ext, contentType);

        row.title = name || base;
        row.file_path = uploaded;
        row.file_name = storedName.slice(0, 200);
        row.file_size = blob.size;
        row.file_type = contentType;
      }

      const { error: failed } = await supabase.from("saved_items").insert(row);
      if (failed) throw new Error("Couldn't save that. Try again in a moment.");

      reset();
      router.refresh();
    } catch (caught) {
      if (uploaded) await removeSaved(uploaded);
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePin(item: SavedItem) {
    setError(null);
    const { error: failed } = await createClient()
      .from("saved_items")
      .update({ pinned: !item.pinned })
      .eq("id", item.id);

    if (failed) {
      setError("Couldn't update that. Try again.");
      return;
    }
    router.refresh();
  }

  async function remove(item: SavedItem) {
    setError(null);
    setConfirmId(null);

    const { error: failed } = await createClient()
      .from("saved_items")
      .delete()
      .eq("id", item.id);

    if (failed) {
      setError("Couldn't delete that. Try again.");
      return;
    }

    if (item.filePath) await removeSaved(item.filePath);
    router.refresh();
  }

  async function copy(item: SavedItem) {
    const text = item.kind === "link" ? item.url : item.body;
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setError("Couldn't copy that.");
    }
  }

  async function download(item: SavedItem) {
    if (!item.filePath) return;
    try {
      await downloadSaved(item.filePath, item.fileName ?? "file");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Couldn't download that.");
    }
  }

  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-xs transition active:scale-95 ${
      selected
        ? "chip-on font-medium"
        : "bg-canvas/10 text-canvas ring-1 ring-canvas/20"
    }`;

  const pick = (selected: boolean) =>
    `rounded-full px-3 py-1.5 text-xs ${selected ? "chip-on font-medium" : "well text-plum"}`;

  const modes: { key: Mode; label: string; icon: LucideIcon }[] = [
    { key: "link", label: "Link", icon: Link2 },
    { key: "file", label: "File", icon: FileGeneric },
    { key: "text", label: "Note", icon: StickyNote },
  ];

  return (
    <div className="mt-5 flex flex-col gap-5">
      <section className="paper p-5">
        <p className="text-sm text-muted">Save something so it doesn&apos;t get lost in chat.</p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {modes.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => open(key)}
              className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-sm transition active:scale-95 ${
                mode === key ? "chip-on font-medium" : "well text-plum"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        {mode && (
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
            {mode === "link" && (
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                inputMode="url"
                autoCapitalize="none"
                placeholder="Paste a web address"
                className={field}
              />
            )}

            {mode === "file" && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept={FILE_ACCEPT}
                  className="hidden"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="well flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-sm text-plum"
                >
                  <span className="min-w-0 truncate">
                    {file ? file.name : "Choose a file (up to 10 MB)"}
                  </span>
                  {file && <span className="shrink-0 text-xs text-muted">{formatSize(file.size)}</span>}
                </button>
              </>
            )}

            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={TITLE_MAX}
              placeholder={mode === "text" ? "Title" : "Title (optional)"}
              className={field}
            />

            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={BODY_MAX}
              rows={mode === "text" ? 4 : 2}
              placeholder={mode === "text" ? "What do you want to keep?" : "A note (optional)"}
              className={`${field} resize-none`}
            />

            <div className="flex flex-wrap gap-1.5">
              {SAVED_CATEGORIES.map((c) => (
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
              <button type="button" onClick={reset} className="rounded-full px-4 py-2.5 text-sm text-muted">
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submit()}
                className="chip-on rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
              >
                {busy ? "Saving..." : "Save it"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-rose">
            {error}
          </p>
        )}
      </section>

      {items.length > 0 && (
        <div className="flex flex-col gap-3">
          <label className="relative block">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-canvas/60" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className="w-full rounded-full bg-canvas/10 py-2.5 pl-10 pr-4 text-sm text-canvas outline-none ring-1 ring-canvas/20 placeholder:text-canvas/50 focus:ring-2"
            />
          </label>

          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
            {(
              [
                ["all", "All"],
                ["link", "Links"],
                ["file", "Files"],
                ["text", "Notes"],
              ] as const
            ).map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTypeFilter(key)} className={chip(typeFilter === key)}>
                {label}
              </button>
            ))}
          </div>

          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-1">
            <button type="button" onClick={() => setCategoryFilter(null)} className={chip(categoryFilter === null)}>
              Every kind
            </button>
            {SAVED_CATEGORIES.map((c) => (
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
          <p className="font-display text-3xl text-canvas">Nothing saved yet.</p>
          <p className="mx-auto mt-2 max-w-xs text-sm text-canvas/65">
            Links, documents, addresses and the things you&apos;ll need again.
          </p>
        </div>
      ) : shown.length === 0 ? (
        <p className="text-center text-sm text-canvas/70">Nothing matches that.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((item) => {
            const kind = item.kind === "file" ? fileKind(item.fileName ?? "", item.fileType) : null;
            const Glyph = item.kind === "link" ? Link2 : item.kind === "text" ? StickyNote : FILE_ICONS[kind ?? "file"];

            return (
              <li
                key={item.id}
                className="paper p-4"
                style={{ borderLeft: `5px solid ${ACCENT[item.kind]}` }}
              >
                <div className="flex items-start gap-3">
                  {kind === "image" && item.filePath ? (
                    <Thumb path={item.filePath} />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blush text-plum">
                      <Glyph size={22} />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="break-words font-display text-lg leading-snug text-plum">{item.title}</p>

                    {item.kind === "link" && item.url && (
                      <p className="truncate text-sm text-muted">{domainOf(item.url)}</p>
                    )}
                    {item.kind === "file" && (
                      <p className="truncate text-sm text-muted">
                        {item.fileName}
                        {item.fileSize ? ` · ${formatSize(item.fileSize)}` : ""}
                      </p>
                    )}
                    {item.body && (
                      <p
                        className={`mt-1 whitespace-pre-wrap break-words text-sm text-ink ${
                          item.kind === "text" ? "" : "line-clamp-3"
                        }`}
                      >
                        {item.body}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={item.pinned ? "Unpin" : "Pin to the top"}
                    aria-pressed={item.pinned}
                    onClick={() => void togglePin(item)}
                    className={`shrink-0 p-1.5 transition active:scale-90 ${
                      item.pinned ? "text-rose" : "text-muted"
                    }`}
                  >
                    <Pin size={16} fill={item.pinned ? "currentColor" : "none"} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {item.kind === "link" && item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="chip-on flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium"
                    >
                      <ExternalLink size={13} />
                      Open
                    </a>
                  )}

                  {item.kind === "file" && (
                    <button
                      type="button"
                      onClick={() => void download(item)}
                      className="chip-on flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium"
                    >
                      <Download size={13} />
                      Download
                    </button>
                  )}

                  {item.kind !== "file" && (
                    <button
                      type="button"
                      onClick={() => void copy(item)}
                      className="well flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-plum"
                    >
                      {copiedId === item.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedId === item.id ? "Copied" : item.kind === "link" ? "Copy link" : "Copy"}
                    </button>
                  )}

                  <span className="text-muted">
                    {categoryLabel(item.category)} · {item.who} · {item.when}
                  </span>

                  {item.mine && (
                    <span className="ml-auto">
                      {confirmId === item.id ? (
                        <span className="flex items-center gap-2">
                          <button type="button" onClick={() => setConfirmId(null)} className="text-muted">
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(item)}
                            className="chip-on rounded-full px-2.5 py-1 font-medium"
                          >
                            Delete?
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          aria-label="Delete"
                          onClick={() => setConfirmId(item.id)}
                          className="p-1 text-muted active:scale-90"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}