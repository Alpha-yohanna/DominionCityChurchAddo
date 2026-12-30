"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CirclePlay, Play } from "lucide-react";
import { cn } from "cn";
import { Skyline } from "@/components/brand/skyline";
import { PlatformLogo } from "@/components/church/social-media-links";
import { MEDIA_CATEGORY_LABELS } from "@/lib/domain/labels";
import type { MediaItem } from "@/lib/domain/types";
import { MEDIA_PROVIDER_LABELS, resolveMediaUrl } from "@/lib/media/providers";
import { markOpenedInApp } from "./opened-in-app";

export type CardItem = Pick<MediaItem, "id" | "title" | "sourceUrl" | "category" | "imageUrl">;

const CARD_SIZES = "(min-width: 1024px) 340px, (min-width: 640px) 50vw, 100vw";

/** Uploaded thumbnail, else YouTube's own cover, else a plain church-blue cover. */
export function MediaThumb({ item, sizes = CARD_SIZES, priority }: { item: CardItem; sizes?: string; priority?: boolean }) {
  const media = resolveMediaUrl(item.sourceUrl);
  const src = item.imageUrl ?? media?.thumbnailUrl;
  // A cover disappears when its video is deleted.
  const [broken, setBroken] = useState<string | null>(null);
  if (src && src !== broken) {
    return <Image src={src} alt="" fill sizes={sizes} priority={priority} onError={() => setBroken(src)} className="object-cover" />;
  }
  return (
    <span className="absolute inset-0 isolate flex items-center justify-center overflow-hidden bg-brand text-white/25">
      <Skyline className="-z-10" />
      {media && media.provider !== "file" ? <PlatformLogo platform={media.provider} className="size-14" /> : <CirclePlay className="size-14" strokeWidth={1.25} aria-hidden />}
    </span>
  );
}

/** Which platform a video comes from, small in the corner of its thumbnail. */
export function PlatformTag({ item }: { item: CardItem }) {
  const provider = resolveMediaUrl(item.sourceUrl)?.provider;
  if (!provider) return null;
  return (
    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-brand-navy/80 px-2.5 py-1 text-[0.6875rem] font-semibold text-white backdrop-blur-sm">
      {provider !== "file" && <PlatformLogo platform={provider} className="size-3" />}
      {MEDIA_PROVIDER_LABELS[provider]}
    </span>
  );
}

/** Opens the video inside the site. `replace` keeps "Back" pointing at the page the viewer came from. */
export function MediaCard({
  item,
  layout = "stacked",
  replace,
  progress,
}: {
  item: CardItem;
  layout?: "stacked" | "row";
  replace?: boolean;
  /** 0 to 1, for videos already started. */
  progress?: number;
}) {
  const row = layout === "row";
  return (
    <Link
      href={`/watch/${item.id}`}
      replace={replace}
      onNavigate={markOpenedInApp}
      className={cn("group block rounded-2xl focus-visible:outline-offset-4", row && "grid grid-cols-[9rem_minmax(0,1fr)] items-center gap-4")}
    >
      <span className="relative block aspect-video overflow-hidden rounded-2xl bg-muted shadow-card transition-shadow duration-300 group-hover:shadow-lift">
        <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.04]">
          <MediaThumb item={item} sizes={row ? "144px" : undefined} />
        </span>
        {!row && <PlatformTag item={item} />}
        <span
          className={cn(
            "absolute inline-flex items-center justify-center rounded-full bg-white text-brand shadow-lift transition-transform duration-300 group-hover:scale-110",
            row ? "right-2 bottom-2 size-7" : "right-3 bottom-3 size-11",
          )}
        >
          <Play className={cn("translate-x-px fill-current", row ? "size-3" : "size-4.5")} aria-hidden />
        </span>
        {progress !== undefined && (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/40" aria-hidden>
            <span className="block h-full bg-brand-sky" style={{ width: `${Math.round(progress * 100)}%` }} />
          </span>
        )}
      </span>
      <span className={cn("block min-w-0", !row && "px-1 pt-3.5")}>
        <span
          className={cn(
            "line-clamp-2 font-heading leading-snug font-bold break-words text-brand-navy transition-colors group-hover:text-brand",
            row ? "text-sm" : "text-[1.0625rem]",
          )}
        >
          {item.title}
        </span>
        <span className="mt-1 block text-[0.8125rem] text-muted-foreground">
          {MEDIA_CATEGORY_LABELS[item.category]}
          {progress !== undefined && `, ${Math.round(progress * 100)}% watched`}
        </span>
      </span>
    </Link>
  );
}
