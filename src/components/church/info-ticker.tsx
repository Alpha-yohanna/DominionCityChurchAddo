"use client";

import Link from "next/link";
import { useState, type CSSProperties, type FocusEvent } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "cn";
import type { TickerMessage } from "@/lib/ticker-messages";

const LOOP_SECONDS = 35;
/** Past this much text the loop lengthens, so extra announcements never make it too fast to read. */
const LOOP_CHARACTERS = 320;

/**
 * Moving strip of church information. The list is rendered twice for a seamless
 * loop; the copy is hidden from screen readers and the keyboard. The movement
 * itself is the `ticker-track` utility in globals.css, which also shows the
 * messages standing still for people who prefer reduced motion.
 */
export function InfoTicker({ messages, className }: { messages: TickerMessage[]; className?: string }) {
  const [paused, setPaused] = useState(false);
  const characters = messages.reduce((n, m) => n + m.label.length + m.detail.length, 0);
  const seconds = Math.round(LOOP_SECONDS * Math.max(1, characters / LOOP_CHARACTERS));

  /** Keyboard focus stops the strip at its start (see globals.css); bring the focused link into view. */
  function showFocused(e: FocusEvent<HTMLElement>) {
    const link = e.target;
    if (!link.matches("a:focus-visible")) return;
    requestAnimationFrame(() => link.scrollIntoView({ block: "nearest", inline: "center" }));
  }

  return (
    <section aria-label="Church information" className={cn("no-print relative bg-brand text-white", className)}>
      <div
        className="ticker-view overflow-hidden"
        onFocus={showFocused}
        onBlur={(e) => {
          e.currentTarget.scrollLeft = 0;
        }}
      >
        <div
          className="ticker-track"
          data-paused={paused || undefined}
          style={{ "--ticker-duration": `${seconds}s` } as CSSProperties}
        >
          <MessageList messages={messages} />
          <MessageList messages={messages} copy />
        </div>
      </div>
      <div className="absolute inset-y-0 right-0 flex bg-brand before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:w-8 before:bg-linear-to-l before:from-brand before:to-transparent motion-reduce:hidden">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play moving church information" : "Pause moving church information"}
          className="inline-flex size-11 items-center justify-center text-white/85 transition-colors hover:text-white focus-visible:-outline-offset-4 focus-visible:outline-white"
        >
          {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
        </button>
      </div>
    </section>
  );
}

function MessageList({ messages, copy = false }: { messages: TickerMessage[]; copy?: boolean }) {
  return (
    <ul className={cn("ticker-list", copy && "motion-reduce:hidden")} aria-hidden={copy || undefined}>
      {messages.map((m) => (
        <li key={m.id} className="flex items-center text-xs font-bold tracking-[0.12em] uppercase motion-reduce:tracking-[0.06em] max-sm:motion-reduce:w-full">
          <Message message={m} copy={copy} />
          <span aria-hidden className="mx-5 size-1.5 shrink-0 rounded-full bg-brand-200 max-sm:motion-reduce:hidden sm:mx-7 sm:motion-reduce:mx-4" />
        </li>
      ))}
    </ul>
  );
}

function Message({ message: { label, detail, href }, copy }: { message: TickerMessage; copy: boolean }) {
  const text = (
    <>
      {label}
      <span aria-hidden className="mx-2.5 font-normal text-white/45">
        |
      </span>
      <span className="sr-only">: </span>
      <span className="font-semibold text-white/85">{detail}</span>
    </>
  );
  const row = "flex min-h-11 items-center whitespace-nowrap motion-reduce:block motion-reduce:min-h-0 motion-reduce:py-1.5 motion-reduce:leading-5 motion-reduce:whitespace-normal";
  if (!href) return <span className={row}>{text}</span>;

  const link = cn(row, "underline-offset-4 hover:underline focus-visible:-outline-offset-4 focus-visible:outline-white");
  const tabIndex = copy ? -1 : undefined;
  if (href.startsWith("https://")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={link} tabIndex={tabIndex}>
        {text}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={link} tabIndex={tabIndex} prefetch={copy ? false : undefined}>
      {text}
    </Link>
  );
}
