import type { Metadata } from "next";
import { Suspense } from "react";
import { CirclePlay, CloudOff } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaBrowser } from "@/features/media/media-browser";
import { getPublishedMedia } from "@/features/media/queries";

export const metadata: Metadata = {
  title: "Media Centre",
  description: "Sermons, services and highlights from Dominion City Addo Road.",
};

export default function MediaCentrePage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <PageHeader title="Media Centre" description="Sermons, services and highlights from the Dominion City Addo Road family." />
      <Suspense fallback={<LibrarySkeleton />}>
        <Library />
      </Suspense>
    </div>
  );
}

async function Library() {
  const { items, failed } = await getPublishedMedia();
  if (failed) {
    return (
      <EmptyState icon={CloudOff} title="Videos couldn't be loaded" description="Please try again in a minute. The rest of the site is working." />
    );
  }
  if (items.length === 0) {
    return <EmptyState icon={CirclePlay} title="No videos yet" description="Sermons and service recordings will appear here once the church adds them." />;
  }
  return (
    <MediaBrowser
      items={items.map(({ id, title, description, sourceUrl, category, imageUrl, featured }) => ({
        id, title, description, sourceUrl, category, imageUrl, featured,
      }))}
    />
  );
}

function LibrarySkeleton() {
  return (
    <div role="status" aria-label="Loading videos" className="space-y-10">
      <Skeleton className="aspect-video w-full rounded-2xl md:aspect-[5/2] md:rounded-3xl" />
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="aspect-video rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
