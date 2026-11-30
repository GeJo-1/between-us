"use client";

import { MoodFace, moodTone } from "@/components/mood-face";
import { StatusIcon } from "@/components/status-icon";
import { getMood } from "@/lib/moods";
import { getStatus } from "@/lib/statuses";
import { AFFECTIONS } from "@/lib/affection";
import { AffectionIcon } from "@/components/affection-icon";
import { untilLabel } from "@/lib/time";
import {
  readAffection,
  readCheckIn,
  readStatus,
  timeLabel,
  type LocalMessage,
} from "@/lib/chat";

const FALLBACK_TONE = "#c9707f";

export function eventTone(message: LocalMessage) {
  if (message.kind === "checkin") {
    const info = readCheckIn(message.meta);
    return info ? moodTone(info.mood) : FALLBACK_TONE;
  }

    if (message.kind === "status") {
    const info = readStatus(message.meta);
    return (info && getStatus(info.status)?.tone) ?? FALLBACK_TONE;
  }

  if (message.kind === "affection") {
    const key = readAffection(message.meta);
    return AFFECTIONS.find((item) => item.key === key)?.tone ?? FALLBACK_TONE;
  }

  return FALLBACK_TONE;
}

function Energy({ level }: { level: number }) {
  return (
    <div
      className="mt-2 flex items-center gap-1.5"
      role="img"
      aria-label={`Energy ${level} out of 5`}
    >
      <span className="text-[11px] text-muted">Energy</span>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`h-2 w-2 rounded-full ${n <= level ? "bg-rose" : "bg-line"}`}
        />
      ))}
    </div>
  );
}

export function EventContent({
  message,
  mine,
}: {
  message: LocalMessage;
  mine: boolean;
}) {
    if (message.kind === "affection") {
    const key = readAffection(message.meta);
    const item = AFFECTIONS.find((entry) => entry.key === key);

    if (!item) {
      return <span className="italic text-muted">Affection</span>;
    }

    return (
      <div className="min-w-44">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-plum-deep"
            style={{ backgroundColor: item.tone }}
          >
            <AffectionIcon kind={item.key} size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-muted">Affection</p>
            <p className="font-display text-xl leading-tight text-plum">
              {item.label}
            </p>
          </div>
        </div>

        <p className="mt-1.5 text-right text-[10px] text-muted">
          {timeLabel(message.created_at)}
        </p>
      </div>
    );
  }

  if (message.kind === "checkin") {
    const info = readCheckIn(message.meta);
    const mood = info ? getMood(info.mood) : null;

    if (!info || !mood) {
      return <span className="italic text-muted">Mood update</span>;
    }

    return (
      <div className="min-w-44">
        <div className="flex items-center gap-3">
          <MoodFace mood={info.mood} size={44} />
          <div className="min-w-0">
            <p className="text-xs text-muted">Mood update</p>
            <p className="font-display text-xl leading-tight text-plum">
              {mood.label}
            </p>
          </div>
        </div>

        {info.energy && <Energy level={info.energy} />}

        {info.note && (
          <p className="mt-2 whitespace-pre-wrap wrap-break-word font-hand text-xl leading-snug text-ink">
            {info.note}
          </p>
        )}

        <p className="mt-1.5 text-right text-[10px] text-muted">
          {timeLabel(message.created_at)}
        </p>
      </div>
    );
  }

  const info = readStatus(message.meta);
  const status = info ? getStatus(info.status) : null;

  if (!info || !status) {
    return <span className="italic text-muted">Status update</span>;
  }

  return (
    <div className="min-w-44">
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-plum-deep"
          style={{ backgroundColor: status.tone }}
        >
          <StatusIcon status={status.key} size={20} />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted">Status update</p>
          <p className="font-display text-xl leading-tight text-plum">
            {status.label}
          </p>
          {mine && info.expires_at && (
            <p className="text-xs text-muted">
              until {untilLabel(info.expires_at)}
            </p>
          )}
        </div>
      </div>

      {info.note && (
        <p className="mt-2 whitespace-pre-wrap wrap-break-word font-hand text-xl leading-snug text-ink">
          {info.note}
        </p>
      )}

      <p className="mt-1.5 text-right text-[10px] text-muted">
        {timeLabel(message.created_at)}
      </p>
    </div>
  );
}