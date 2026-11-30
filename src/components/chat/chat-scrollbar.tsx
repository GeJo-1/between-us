"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { motion } from "motion/react";
import { dayLabel } from "@/lib/chat";

type Props = {
  scrollRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  now: number;
};

export function ChatScrollbar({ scrollRef, contentRef, now }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const grab = useRef<{ startY: number; startScroll: number } | null>(null);

  const [metrics, setMetrics] = useState({
    top: 0,
    height: 0,
    scrollable: false,
  });
  const [awake, setAwake] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [label, setLabel] = useState("");

  const measure = useCallback(() => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const trackHeight = track.clientHeight;
    const overflow = el.scrollHeight - el.clientHeight;

    if (overflow <= 1 || trackHeight <= 0) {
      setMetrics((prev) =>
        prev.scrollable ? { top: 0, height: 0, scrollable: false } : prev
      );
      return;
    }

    const height = Math.max(40, (el.clientHeight / el.scrollHeight) * trackHeight);
    const top = (el.scrollTop / overflow) * (trackHeight - height);
    setMetrics({ top, height, scrollable: true });
  }, [scrollRef]);

  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setAwake(false), 1200);
  }, []);

  const updateLabel = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const edge = el.getBoundingClientRect().top + 12;
    const rows = el.querySelectorAll<HTMLElement>("[data-ts]");

    for (const row of rows) {
      if (row.getBoundingClientRect().bottom > edge) {
        const ts = row.dataset.ts;
        if (ts) setLabel(dayLabel(ts, now));
        return;
      }
    }
  }, [scrollRef, now]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    function onScroll() {
      measure();
      wake();
      updateLabel();
    }

    el.addEventListener("scroll", onScroll, { passive: true });

    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    if (contentRef.current) observer.observe(contentRef.current);

    return () => {
      el.removeEventListener("scroll", onScroll);
      observer.disconnect();
      clearTimeout(hideTimer.current);
    };
  }, [scrollRef, contentRef, measure, wake, updateLabel]);

  function onThumbDown(event: React.PointerEvent<HTMLDivElement>) {
    const el = scrollRef.current;
    if (!el) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    grab.current = { startY: event.clientY, startScroll: el.scrollTop };
    setDragging(true);
    updateLabel();
  }

  function onThumbMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = scrollRef.current;
    const track = trackRef.current;
    const start = grab.current;
    if (!el || !track || !start) return;

    const room = track.clientHeight - metrics.height;
    if (room <= 0) return;

    const ratio = (el.scrollHeight - el.clientHeight) / room;
    el.scrollTo({
      top: start.startScroll + (event.clientY - start.startY) * ratio,
      behavior: "auto",
    });
  }

  function onThumbUp(event: React.PointerEvent<HTMLDivElement>) {
    grab.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    wake();
  }

  function onTrackDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const room = track.clientHeight - metrics.height;
    if (room <= 0) return;

    const rect = track.getBoundingClientRect();
    const ratio = (event.clientY - rect.top - metrics.height / 2) / room;
    const clamped = Math.min(1, Math.max(0, ratio));

    el.scrollTo({
      top: clamped * (el.scrollHeight - el.clientHeight),
      behavior: "smooth",
    });
    wake();
  }

  const show = metrics.scrollable && (awake || hovered || dragging);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      onPointerDown={onTrackDown}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={`absolute bottom-2 right-0.5 top-2 z-30 w-3.5 transition-opacity duration-300 ${
        show ? "opacity-100" : "opacity-0"
      } ${
        metrics.scrollable
          ? show
            ? "pointer-events-auto"
            : "pointer-events-none [@media(hover:hover)]:pointer-events-auto"
          : "pointer-events-none"
      }`}
    >
      <div className="scroll-track absolute inset-y-0 right-0.5 w-1.5 rounded-full" />

      <div
        onPointerDown={onThumbDown}
        onPointerMove={onThumbMove}
        onPointerUp={onThumbUp}
        onPointerCancel={onThumbUp}
        className="group absolute inset-x-0 cursor-grab touch-none"
        style={{ top: metrics.top, height: metrics.height }}
      >
        <span
          data-active={dragging}
          className="scroll-thumb absolute inset-y-0 right-0.5 w-1.5 rounded-full transition-[width] duration-150 group-hover:w-2.5 data-[active=true]:w-2.5"
        />
      </div>

      {dragging && label && (
        <motion.div
          initial={{ opacity: 0, x: 6 }}
          animate={{ opacity: 1, x: 0 }}
          className="paper pointer-events-none absolute right-6 whitespace-nowrap rounded-full! px-3 py-1 text-xs text-plum"
          style={{ top: metrics.top + metrics.height / 2 - 14 }}
        >
          {label}
        </motion.div>
      )}
    </div>
  );
}