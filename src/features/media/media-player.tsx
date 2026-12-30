"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { VideoOff } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/shared/spinner";
import type { MediaItem } from "@/lib/domain/types";
import { formatPosition, parseProgress, readProgressRaw, saveProgress } from "@/lib/media/progress";
import { embedUrl, MEDIA_PROVIDER_LABELS, resolveMediaUrl, type ResolvedMedia } from "@/lib/media/providers";
import { loadYouTubeApi, type YouTubePlayer as YTPlayer } from "./youtube-api";
import { wasOpenedInApp } from "./opened-in-app";

const SLOW_AFTER_MS = 12_000;
const SAVE_EVERY_MS = 5_000;

const FRAME_ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; web-share";
/**
 * Embedded pages may play video, but never move this site to another page or
 * open a new tab. Instagram's play button is a plain link to Instagram until
 * its player has loaded, so on a slow connection pressing it would leave the
 * site. The link to the original is under the player instead.
 */
const FRAME_SANDBOX = "allow-scripts allow-same-origin allow-presentation allow-forms";

const REMOVED = "This video has been removed or made private by its owner.";
/** YouTube gives the same answer for all three. */
const NOT_ALLOWED = "Its owner doesn't allow it to be played on other websites, or it has been removed or made private.";
const FAILED = "This video couldn't be played. It may have been removed, or the connection may have dropped.";
const BUSY = "TikTok can't send this video right now. Please try again in a few minutes.";

/** TikTok's codes: 1001 no such video, 2xxx its servers or limits, 3xxx playback on this device. */
function tiktokError(code: unknown): string {
  if (code === 1001) return REMOVED;
  return typeof code === "number" && code >= 2000 && code < 3000 ? BUSY : FAILED;
}

interface PlayerProps {
  media: ResolvedMedia;
  title: string;
  autoplay: boolean;
  /** Seconds to resume from; 0 for the beginning. */
  start: number;
  onReady: () => void;
  onError: (message: string) => void;
  onProgress: (time: number, duration: number) => void;
}

type Item = Pick<MediaItem, "id" | "title" | "sourceUrl" | "orientation">;

/**
 * Plays any supported video inside the site, with each platform's official
 * player. Next.js keeps recently visited pages alive but hidden, so the player
 * is removed when its page is hidden; otherwise the sound would carry on.
 */
export function MediaPlayer({
  item,
  notice,
  originalUrl,
}: {
  item: Item;
  /** Why the platform is known to refuse this video. Shown in place of the player, which can still be tried. */
  notice?: string | null;
  /** Offered, never opened by itself, when the video can't be played here. */
  originalUrl?: string;
}) {
  const media = resolveMediaUrl(item.sourceUrl);
  const [session, setSession] = useState<{ key: number; start: number; autoplay: boolean } | null>(null);
  const [state, setState] = useState<"loading" | "slow" | "ready">("loading");
  const [error, setError] = useState<string | null>(null);
  const [ignoreNotice, setIgnoreNotice] = useState(false);

  const begin = useCallback((start: number, autoplay: boolean) => {
    setState("loading");
    setError(null);
    setSession({ key: Date.now(), start, autoplay });
  }, []);

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => begin(parseProgress(readProgressRaw())[item.id]?.time ?? 0, wasOpenedInApp()));
    return () => {
      cancelAnimationFrame(frame);
      setSession(null);
    };
  }, [begin, item.id]);

  useEffect(() => {
    if (!session || state !== "loading") return;
    const t = setTimeout(() => setState("slow"), SLOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [session, state]);

  const lastSave = useRef(0);
  const onProgress = useCallback(
    (time: number, duration: number) => {
      const now = Date.now();
      if (now - lastSave.current < SAVE_EVERY_MS) return;
      lastSave.current = now;
      saveProgress(item.id, time, duration);
    },
    [item.id],
  );
  const onReady = useCallback(() => setState("ready"), []);

  if (!media) return <PlayerError message={FAILED} />;
  const refused = error ?? (ignoreNotice ? null : notice);
  if (refused) {
    return (
      <PlayerError message={refused} post={media.post}>
        {!error && (
          <Button
            variant="outline"
            className={ERROR_ACTION}
            onClick={() => {
              setIgnoreNotice(true);
              begin(0, true);
            }}
          >
            Try anyway
          </Button>
        )}
        {originalUrl && (
          <Button asChild variant="outline" className={ERROR_ACTION}>
            <a href={originalUrl} target="_blank" rel="noopener noreferrer">
              Open on {MEDIA_PROVIDER_LABELS[media.provider]}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        )}
      </PlayerError>
    );
  }

  const Player = PLAYERS[media.provider];
  const portrait = item.orientation === "portrait";
  const post = media.provider === "instagram" || media.post;
  return (
    <div>
      <div className="overflow-hidden rounded-2xl bg-brand-navy sm:rounded-3xl">
        <div
          className={cn(
            "relative mx-auto w-full",
            // Portrait videos are as tall as the screen comfortably allows, never wider than a phone.
            post ? (media.post ? "aspect-[4/5] max-w-[31rem]" : "max-w-[25rem]") : portrait ? "aspect-[9/16] max-w-[min(24rem,calc(78dvh*9/16))]" : "aspect-video max-w-[calc(78dvh*16/9)]",
          )}
        >
          {session && (
            <Player
              key={session.key}
              media={media}
              title={item.title}
              autoplay={session.autoplay}
              start={session.start}
              onReady={onReady}
              onError={setError}
              onProgress={onProgress}
            />
          )}
          {state !== "ready" && (
            <div
              className={cn(
                "pointer-events-none flex flex-col items-center justify-center gap-3 px-6 text-center text-sm text-white/80",
                post && !media.post ? "min-h-96" : "absolute inset-0",
              )}
              role="status"
            >
              <Spinner className="size-6" />
              {state === "slow"
                ? `${MEDIA_PROVIDER_LABELS[media.provider]} is taking a while to answer. Your connection may be slow, or the video may no longer be available.`
                : media.post
                  ? "Loading post"
                  : "Loading video"}
            </div>
          )}
        </div>
      </div>
      {session && session.start > 0 && RESUMES.has(media.provider) && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          Continuing from {formatPosition(session.start)}.
          <button type="button" onClick={() => begin(0, true)} className="py-1.5 font-semibold text-brand hover:underline">
            Start from the beginning
          </button>
        </p>
      )}
      {LIMITS[media.provider] && (
        <p className="mt-3 text-[0.8125rem] leading-relaxed text-muted-foreground">
          {LIMITS[media.provider]}{" "}
          <a href={media.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-semibold whitespace-nowrap text-brand hover:underline">
            View on {MEDIA_PROVIDER_LABELS[media.provider]}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      )}
    </div>
  );
}

/** What the platform itself may refuse. It says so inside its own player, so the reason is explained here. */
const LIMITS: Partial<Record<ResolvedMedia["provider"], string>> = {
  tiktok: "Played by TikTok's own player.",
  instagram: "If it says “Watch on Instagram”, Instagram doesn't let this Reel play on other websites, usually because of its music.",
  facebook: "If it says it's unavailable, Facebook doesn't let it show on other websites, or it has been removed.",
};

/** Players that report, and can return to, a position. */
const RESUMES = new Set<ResolvedMedia["provider"]>(["youtube", "tiktok", "file"]);

const ERROR_ACTION = "border-white/30 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white";

export function PlayerError({ message, post, children }: { message: string; post?: boolean; children?: ReactNode }) {
  return (
    <div role="alert" className="flex min-h-64 flex-col items-center justify-center rounded-2xl bg-brand-navy px-6 py-12 text-center text-white sm:min-h-80 sm:rounded-3xl">
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-white/10">
        <VideoOff className="size-5" aria-hidden />
      </span>
      <p className="font-heading text-lg font-bold">{post ? "This post can't be shown here" : "This video can't be played here"}</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/75">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button asChild className="bg-white text-brand shadow-none hover:bg-brand-100">
          <Link href="/watch">Browse other videos</Link>
        </Button>
        {children}
      </div>
    </div>
  );
}

function Fill({ children }: { children?: ReactNode }) {
  return <div className="absolute inset-0 z-10">{children}</div>;
}

function YouTubePlayer({ media, title, autoplay, start, onReady, onError, onProgress }: PlayerProps) {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = holder.current!;
    // Made by hand because YouTube's script takes the element over and removes it itself.
    const frame = document.createElement("iframe");
    frame.src = embedUrl(media, { origin: location.origin, autoplay, start })!;
    frame.title = title;
    frame.allow = FRAME_ALLOW;
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.className = "size-full border-0";
    // The video still plays if the script below is blocked; only errors and resuming are lost.
    frame.addEventListener("load", onReady, { once: true });
    box.append(frame);

    let player: YTPlayer | null = null;
    let live = true;
    const report = () => {
      if (player?.getPlayerState?.() === 1) onProgress(player.getCurrentTime(), player.getDuration());
    };
    const timer = setInterval(report, 1000);
    loadYouTubeApi()
      .then((YT) => {
        if (!live) return;
        player = new YT.Player(frame, {
          events: {
            onReady,
            onError: ({ data }) => onError(data === 100 ? REMOVED : data === 101 || data === 150 ? NOT_ALLOWED : FAILED),
          },
        });
      })
      .catch(() => {});
    return () => {
      live = false;
      clearInterval(timer);
      try {
        player?.destroy();
      } catch {}
      box.replaceChildren();
    };
  }, [media.id, title, autoplay, start]); // eslint-disable-line react-hooks/exhaustive-deps -- callbacks are stable; media is rebuilt each render
  return (
    <Fill>
      <div ref={holder} className="size-full" />
    </Fill>
  );
}

/** TikTok's player talks to the page in documented messages (developers.tiktok.com/doc/embed-player). */
function TikTokPlayer({ media, title, autoplay, start, onReady, onError, onProgress }: PlayerProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    let sought = start === 0;
    function onMessage(e: MessageEvent) {
      const frame = ref.current?.contentWindow;
      if (!frame || e.source !== frame || e.origin !== "https://www.tiktok.com") return;
      const data = e.data as { type?: string; value?: unknown } | null;
      const value = (data?.value ?? {}) as Record<string, unknown>;
      if (data?.type === "onPlayerReady") onReady();
      else if (data?.type === "onPlayerError") {
        // 3002: the browser refused to start by itself; the viewer can still press play.
        if (value.errorCode !== 3002) onError(tiktokError(value.errorCode));
      } else if (data?.type === "onCurrentTime") {
        if (!sought) {
          sought = true;
          frame.postMessage({ "x-tiktok-player": true, type: "seekTo", value: start }, "https://www.tiktok.com");
        } else if (Number(value.currentTime) > 0) onProgress(Number(value.currentTime), Number(value.duration));
      }
    }
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, [start, onReady, onError, onProgress]);
  return (
    <Fill>
      <Frame ref={ref} src={embedUrl(media, { origin: location.origin, autoplay })!} title={title} />
    </Fill>
  );
}

function FacebookPlayer({ media, title, onReady }: PlayerProps) {
  return (
    <Fill>
      <div className={cn("size-full", media.post && "bg-white")}>
        <Frame src={embedUrl(media, { origin: location.origin })!} title={title} onLoad={onReady} />
      </div>
    </Fill>
  );
}

/** Instagram shows the whole post, as tall as it says it needs to be. */
function InstagramPlayer({ media, title, onReady }: PlayerProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== ref.current?.contentWindow || e.origin !== "https://www.instagram.com" || typeof e.data !== "string") return;
      try {
        const data = JSON.parse(e.data) as { type?: string; details?: { height?: number } };
        const h = data.type === "MEASURE" ? Number(data.details?.height) : 0;
        if (h > 0) {
          setHeight(Math.min(h, 1200));
          onReady();
        }
      } catch {}
    }
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, [onReady]);
  return (
    <div className={height ? "bg-white" : "absolute inset-0 z-10"} style={height ? { height } : undefined}>
      <Frame ref={ref} src={embedUrl(media, { origin: location.origin })!} title={title} />
    </div>
  );
}

function FilePlayer({ media, title, autoplay, start, onReady, onError, onProgress }: PlayerProps) {
  return (
    <Fill>
      <video
        src={media.id}
        title={title}
        controls
        playsInline
        preload="metadata"
        autoPlay={autoplay}
        className="size-full"
        onLoadedMetadata={(e) => {
          if (start > 0 && start < e.currentTarget.duration) e.currentTarget.currentTime = start;
          onReady();
        }}
        onTimeUpdate={(e) => !e.currentTarget.paused && onProgress(e.currentTarget.currentTime, e.currentTarget.duration)}
        onError={() => onError(FAILED)}
      />
    </Fill>
  );
}

function Frame({ ref, src, title, onLoad }: { ref?: React.Ref<HTMLIFrameElement>; src: string; title: string; onLoad?: () => void }) {
  return (
    <iframe
      ref={ref}
      src={src}
      title={title}
      onLoad={onLoad}
      allow={FRAME_ALLOW}
      allowFullScreen
      sandbox={FRAME_SANDBOX}
      referrerPolicy="strict-origin-when-cross-origin"
      className="size-full border-0"
    />
  );
}

const PLAYERS = {
  youtube: YouTubePlayer,
  tiktok: TikTokPlayer,
  instagram: InstagramPlayer,
  facebook: FacebookPlayer,
  file: FilePlayer,
} satisfies Record<ResolvedMedia["provider"], (props: PlayerProps) => ReactNode>;
