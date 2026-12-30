"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Play, Search, SearchX } from "lucide-react";
import { cn } from "cn";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MEDIA_CATEGORY_LABELS } from "@/lib/domain/labels";
import { MEDIA_CATEGORIES, type MediaItem } from "@/lib/domain/types";
import { matchesSearch } from "@/lib/media/library";
import { parseProgress, readProgressRaw } from "@/lib/media/progress";
import { MEDIA_PROVIDER_LABELS, MEDIA_PROVIDERS, resolveMediaUrl } from "@/lib/media/providers";
import { MediaCard, MediaThumb, PlatformTag } from "./media-card";
import { markOpenedInApp } from "./opened-in-app";

const PAGE = 12;

export type BrowserItem = Pick<MediaItem, "id" | "title" | "description" | "sourceUrl" | "category" | "imageUrl" | "featured">;

/**
 * The Media Centre: featured videos, continue watching, then everything with
 * search and filters. What is chosen is kept in the address, so a refresh, a
 * shared link and "Back" all return to the same view.
 */
export function MediaBrowser({ items }: { items: BrowserItem[] }) {
  const params = useSearchParams();
  const category = MEDIA_CATEGORIES.find((c) => c === params.get("category")) ?? null;
  const provider = MEDIA_PROVIDERS.find((p) => p === params.get("from")) ?? null;
  const query = params.get("q") ?? "";
  const [text, setText] = useState(query);
  const [shown, setShown] = useState(PAGE);

  function setParam(name: string, value: string | null) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  }

  // The list follows the typing at once; the address waits for a pause.
  useEffect(() => {
    if (text.trim() === query) return;
    const t = setTimeout(() => setParam("q", text.trim()), 300);
    return () => clearTimeout(t);
  }, [text, query]);

  const providerOf = useMemo(() => new Map(items.map((i) => [i.id, resolveMediaUrl(i.sourceUrl)?.provider])), [items]);
  const categories = MEDIA_CATEGORIES.filter((c) => items.some((i) => i.category === c));
  const providers = MEDIA_PROVIDERS.filter((p) => [...providerOf.values()].includes(p));

  const results = items.filter(
    (i) => (!category || i.category === category) && (!provider || providerOf.get(i.id) === provider) && matchesSearch(i, text),
  );
  const filtering = !!(category || provider || text.trim());
  const featured = items.filter((i) => i.featured);

  function clear() {
    setText("");
    setShown(PAGE);
    window.history.replaceState(null, "", window.location.pathname);
  }

  return (
    <div className="space-y-12">
      {!filtering && featured.length > 0 && <Featured items={featured.slice(0, 5)} />}
      {!filtering && <ContinueWatching items={items} />}

      <section aria-labelledby="library-heading">
        <h2 id="library-heading" className="font-heading text-xl font-bold text-brand-navy">
          All videos
        </h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setShown(PAGE);
              }}
              placeholder="Search by title or topic"
              aria-label="Search videos by title or topic"
              className="pl-11"
            />
          </div>
          {providers.length > 1 && (
            <Select
              value={provider ?? "all"}
              onValueChange={(v) => {
                setParam("from", v === "all" ? null : v);
                setShown(PAGE);
              }}
            >
              <SelectTrigger aria-label="Platform" className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All platforms</SelectItem>
                {providers.map((p) => (
                  <SelectItem key={p} value={p}>
                    {MEDIA_PROVIDER_LABELS[p]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        {categories.length > 1 && (
          <div role="group" aria-label="Category" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {[null, ...categories].map((c) => (
              <button
                key={c ?? "all"}
                type="button"
                aria-pressed={category === c}
                onClick={() => {
                  setParam("category", c);
                  setShown(PAGE);
                }}
                className={cn(
                  "min-h-11 shrink-0 rounded-full border bg-card px-4 text-sm font-semibold whitespace-nowrap text-brand-navy transition-colors hover:border-brand-200 hover:text-brand",
                  category === c && "border-brand bg-brand text-white hover:border-brand hover:text-white",
                )}
              >
                {c ? MEDIA_CATEGORY_LABELS[c] : "All"}
              </button>
            ))}
          </div>
        )}
        <p className="sr-only" role="status">
          {filtering ? `${results.length} ${results.length === 1 ? "video" : "videos"} found` : ""}
        </p>

        {results.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={SearchX}
            title="No videos match"
            description="Try another word, or choose a different category or platform."
            action={
              <Button variant="outline" onClick={clear}>
                Show all videos
              </Button>
            }
          />
        ) : (
          <>
            <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {results.slice(0, shown).map((item) => (
                <li key={item.id}>
                  <MediaCard item={item} />
                </li>
              ))}
            </ul>
            {results.length > shown && (
              <div className="mt-10 flex justify-center">
                <Button variant="outline" size="lg" onClick={() => setShown((n) => n + PAGE)}>
                  Show more videos
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Featured({ items: [first, ...rest] }: { items: BrowserItem[] }) {
  return (
    <section aria-labelledby="featured-heading">
      <h2 id="featured-heading" className="sr-only">
        Featured
      </h2>
      <Link
        href={`/watch/${first.id}`}
        onNavigate={markOpenedInApp}
        className="group grid overflow-hidden rounded-2xl bg-brand-navy text-white shadow-lift focus-visible:outline-offset-4 sm:rounded-3xl md:grid-cols-[1.5fr_1fr]"
      >
        <span className="relative block aspect-video overflow-hidden">
          <span className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]">
            <MediaThumb item={first} sizes="(min-width: 768px) 600px, 100vw" priority />
          </span>
          <PlatformTag item={first} />
        </span>
        <span className="flex flex-col justify-center p-6 sm:p-8">
          <span className="text-sm font-semibold text-brand-200">Featured</span>
          <span className="mt-2 line-clamp-3 pb-1 display-type text-[1.625rem] break-words sm:text-3xl">{first.title}</span>
          {first.description && <span className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/75">{first.description}</span>}
          <span className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-lg bg-white px-5 text-sm font-bold text-brand transition-colors group-hover:bg-brand-100">
            <Play className="size-4 fill-current" aria-hidden />
            Watch now
          </span>
        </span>
      </Link>
      {rest.length > 0 && <Rail items={rest.map((item) => ({ item }))} label="More featured videos" />}
    </section>
  );
}

const subscribe = (onChange: () => void) => {
  addEventListener("storage", onChange);
  return () => removeEventListener("storage", onChange);
};

/** Videos this browser started and didn't finish, most recent first. */
function ContinueWatching({ items }: { items: BrowserItem[] }) {
  const raw = useSyncExternalStore(subscribe, readProgressRaw, () => null);
  const saved = useMemo(() => parseProgress(raw), [raw]);
  const started = items
    .filter((i) => saved[i.id])
    .sort((a, b) => saved[b.id].at - saved[a.id].at)
    .slice(0, 8);
  if (started.length === 0) return null;
  return (
    <section aria-labelledby="continue-heading">
      <h2 id="continue-heading" className="font-heading text-xl font-bold text-brand-navy">
        Continue watching
      </h2>
      <Rail items={started.map((item) => ({ item, progress: saved[item.id].time / saved[item.id].duration }))} label="Continue watching" />
    </section>
  );
}

/** One row of cards that scrolls sideways. */
function Rail({ items, label }: { items: Array<{ item: BrowserItem; progress?: number }>; label: string }) {
  return (
    <ul
      aria-label={label}
      className="-mx-4 mt-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-4 [scrollbar-width:thin] sm:-mx-6 sm:scroll-px-6 sm:px-6"
    >
      {items.map(({ item, progress }) => (
        <li key={item.id} className="w-64 shrink-0 snap-start sm:w-72">
          <MediaCard item={item} progress={progress} />
        </li>
      ))}
    </ul>
  );
}
