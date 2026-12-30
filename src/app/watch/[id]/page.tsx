import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { BackButton } from "@/features/media/back-button";
import { MediaCard } from "@/features/media/media-card";
import { MediaPlayer } from "@/features/media/media-player";
import { getPublishedMedia, getRefusal } from "@/features/media/queries";
import { formatDate } from "@/lib/datetime";
import { MEDIA_CATEGORY_LABELS } from "@/lib/domain/labels";
import type { MediaItem } from "@/lib/domain/types";
import { relatedMedia } from "@/lib/media/library";

const RELATED = 6;

export async function generateMetadata({ params }: PageProps<"/watch/[id]">): Promise<Metadata> {
  const { id } = await params;
  const item = (await getPublishedMedia()).items.find((m) => m.id === id);
  return { title: item?.title ?? "Video" };
}

export default function WatchPage({ params }: PageProps<"/watch/[id]">) {
  return (
    <div>
      <BackButton />
      <Suspense fallback={<WatchSkeleton />}>
        <Watch params={params} />
      </Suspense>
    </div>
  );
}

async function Watch({ params }: Pick<PageProps<"/watch/[id]">, "params">) {
  const { id } = await params;
  const { items } = await getPublishedMedia();
  const item = items.find((m) => m.id === id);
  if (!item) notFound();
  const related = relatedMedia(items, item, RELATED);

  return (
    <div className="mt-3 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-8">
      <article className="min-w-0">
        <Suspense fallback={<PlayerSkeleton />}>
          <Player item={item} />
        </Suspense>
        <h1 className="mt-6 display-type text-[1.75rem] break-words text-brand-navy sm:text-4xl">{item.title}</h1>
        <p className="mt-2.5 text-sm text-muted-foreground">
          {MEDIA_CATEGORY_LABELS[item.category]}, added {formatDate(item.publishedAt ?? item.createdAt)}
        </p>
        {item.description && <div className="mt-5 max-w-2xl leading-[1.75] break-words whitespace-pre-line">{item.description}</div>}
      </article>
      {related.length > 0 && (
        <aside aria-labelledby="related-heading">
          <h2 id="related-heading" className="font-heading text-lg font-bold text-brand-navy">
            Watch next
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {related.map((r) => (
              <li key={r.id}>
                <MediaCard
                  item={{ id: r.id, title: r.title, sourceUrl: r.sourceUrl, category: r.category, imageUrl: r.imageUrl }}
                  layout="row"
                  replace
                />
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}

async function Player({ item: { id, title, sourceUrl, orientation } }: { item: MediaItem }) {
  return <MediaPlayer item={{ id, title, sourceUrl, orientation }} notice={await getRefusal(sourceUrl)} />;
}

function PlayerSkeleton() {
  return <Skeleton className="aspect-video w-full rounded-2xl sm:rounded-3xl" />;
}

function WatchSkeleton() {
  return (
    <div role="status" aria-label="Loading video" className="mt-3 space-y-5 lg:pr-[21rem]">
      <PlayerSkeleton />
      <Skeleton className="h-9 w-3/4" />
    </div>
  );
}
