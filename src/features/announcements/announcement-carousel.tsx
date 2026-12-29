"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

export interface CarouselAnnouncement {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  /** ISO date for <time>, and the same date as members read it. */
  date: string;
  dateLabel: string;
}

const SLIDE_MS = 6000;
const SWIPE_PX = 40;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Published announcements, one at a time. Slides share a single grid cell, so
 * the tallest one sets the height and nothing below moves as they change.
 */
export function AnnouncementCarousel({ items }: { items: CarouselAnnouncement[] }) {
  // `from` is the slide on its way out; null until the first change, so nothing animates on load.
  const [{ index, from, forward }, setSlide] = useState<{ index: number; from: number | null; forward: boolean }>({
    index: 0,
    from: null,
    forward: true,
  });
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

  const count = items.length;
  const many = count > 1;
  // An announcement can expire while the page is open, leaving fewer slides.
  const active = index < count ? index : 0;
  const playing = many && !stopped && !reducedMotion;
  const running = playing && !hovered && !focused && !touching;

  function goTo(next: number, goForward: boolean) {
    if (next !== active) setSlide({ index: next, from: active, forward: goForward });
  }
  const goNext = () => goTo((active + 1) % count, true);
  const goPrevious = () => goTo((active - 1 + count) % count, false);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setSlide({ index: (active + 1) % count, from: active, forward: true }), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [running, active, count]);

  function onPointerDown(e: PointerEvent) {
    if (e.pointerType === "mouse" || !many) return;
    swipe.current = { x: e.clientX, y: e.clientY };
    setTouching(true);
  }
  function onPointerUp(e: PointerEvent) {
    const start = swipe.current;
    endTouch();
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(e.clientY - start.y)) return;
    if (dx < 0) goNext();
    else goPrevious();
  }
  function endTouch() {
    swipe.current = null;
    setTouching(false);
  }

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-labelledby="church-news-heading"
      className="flex min-w-0 flex-col"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Keyboard focus only: a tapped button keeps focus, and must not pause the slides for good.
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
    >
      <div className="flex h-10 items-center justify-between gap-4">
        <h2 id="church-news-heading" className="font-heading text-xl font-bold text-brand-navy">
          Church news
        </h2>
        {many && (
          <div className="hidden gap-2 md:flex">
            <Button type="button" variant="outline" size="icon" className="rounded-full" onClick={goPrevious} aria-label="Previous announcement">
              <ChevronLeft aria-hidden />
            </Button>
            <Button type="button" variant="outline" size="icon" className="rounded-full" onClick={goNext} aria-label="Next announcement">
              <ChevronRight aria-hidden />
            </Button>
          </div>
        )}
      </div>

      <div
        className={cn("mt-4 grid flex-1 overflow-hidden rounded-xl border bg-card", many && "touch-pan-y")}
        aria-live={running ? "off" : "polite"}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={endTouch}
      >
        {items.map((item, i) => {
          const isActive = i === active;
          const isLeaving = !isActive && i === from;
          return (
            <div
              key={item.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              inert={!isActive}
              className={cn(
                "col-start-1 row-start-1 grid min-w-0 animation-duration-700 ease-out motion-reduce:animate-none",
                isActive && from !== null && (forward ? "animate-in slide-in-from-right-full" : "animate-in slide-in-from-left-full"),
                isLeaving && "fill-mode-forwards animate-out motion-reduce:invisible",
                isLeaving && (forward ? "slide-out-to-left-full" : "slide-out-to-right-full"),
                !isActive && !isLeaving && "invisible",
              )}
            >
              <Slide item={item} eager={i === 0} />
            </div>
          );
        })}
      </div>

      {many && (
        <div className="mt-2 flex items-center justify-center">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goTo(i, i > active)}
              aria-label={`Show announcement ${i + 1} of ${count}`}
              aria-current={i === active || undefined}
              className="group flex h-8 items-center px-1"
            >
              <span
                className={cn(
                  "block h-2 rounded-full transition-all motion-reduce:transition-none",
                  i === active ? "w-6 bg-brand" : "w-2 bg-input group-hover:bg-brand-200",
                )}
              />
            </button>
          ))}
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              aria-label={stopped ? "Play announcements" : "Pause announcements"}
              className="ml-1 inline-flex size-8 items-center justify-center text-muted-foreground hover:text-brand"
            >
              {stopped ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function Slide({ item, eager }: { item: CarouselAnnouncement; eager: boolean }) {
  return (
    <article className={cn("grid min-w-0", item.imageUrl ? "grid-rows-[auto_1fr] sm:grid-cols-[2fr_3fr] sm:grid-rows-1" : "bg-brand-50")}>
      {item.imageUrl && (
        // Flyers are usually portrait posters: show the whole flyer, never a crop of its text.
        <div className="relative h-48 bg-brand-50 sm:h-auto sm:min-h-64">
          <Image
            src={item.imageUrl}
            alt=""
            fill
            sizes="(min-width: 640px) 320px, 100vw"
            loading={eager ? "eager" : "lazy"}
            draggable={false}
            className="object-contain"
          />
        </div>
      )}
      <div className="flex min-w-0 flex-col items-start justify-center p-5 sm:p-8">
        <time dateTime={item.date} className="text-sm text-muted-foreground">
          {item.dateLabel}
        </time>
        <h3 className="mt-1.5 line-clamp-2 font-heading text-xl leading-snug font-bold break-words text-brand-navy sm:text-2xl">{item.title}</h3>
        <p className="mt-2 line-clamp-3 max-w-prose text-[0.95rem] leading-relaxed break-words">{item.description}</p>
        <Link
          href={`/announcements/${item.id}`}
          prefetch={false}
          draggable={false}
          aria-label={`Read more: ${item.title}`}
          className="-mb-2 inline-flex items-center gap-1 py-2 text-sm font-semibold text-brand hover:underline"
        >
          Read more <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </article>
  );
}
