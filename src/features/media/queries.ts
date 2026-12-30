import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { DataAccessError, getRepository } from "@/lib/data";
import type { MediaItem } from "@/lib/domain/types";
import { MEDIA_PROVIDER_LABELS, resolveMediaUrl } from "@/lib/media/providers";
import { checkAvailability } from "./link-lookup";

export const MEDIA_TAG = "media";

/** Far more than the church is likely to publish; the first in the chosen order are kept. */
const MAX_PUBLISHED = 500;

export interface PublishedMedia {
  items: MediaItem[];
  /** The list couldn't be read, which is not the same as having no videos. */
  failed: boolean;
}

/**
 * Published videos are public and hold no member data, so one cached copy is
 * shared by everyone. Admin changes call updateTag(MEDIA_TAG). A failure is
 * caught here so that it, too, expires after a minute.
 */
export async function getPublishedMedia(): Promise<PublishedMedia> {
  "use cache";
  cacheTag(MEDIA_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  try {
    const items = await getRepository().listPublishedMedia(MAX_PUBLISHED);
    return { items: items.filter((m) => resolveMediaUrl(m.sourceUrl)), failed: false };
  } catch (err) {
    unstable_rethrow(err);
    // "invalid" on a read means the media_items table isn't there yet, which the database layer has already reported.
    if (!(err instanceof DataAccessError && err.code === "invalid")) console.error("Media Centre videos could not be loaded", err);
    return { items: [], failed: true };
  }
}

/**
 * Why Instagram or Facebook won't show something here, if they are known to
 * refuse it: their players report this only as text of their own. Shared by
 * everyone and asked at most about once an hour per video.
 */
export async function getRefusal(sourceUrl: string): Promise<string | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  const media = resolveMediaUrl(sourceUrl);
  if (!media) return null;
  const name = MEDIA_PROVIDER_LABELS[media.provider];
  switch ((await checkAvailability(media, 4000)).availability) {
    case "removed":
      return `${name} says it has been removed or isn't public.`;
    case "blocked":
      return `${name} doesn't let this video play on other websites, usually because of the music in it.`;
    default:
      return null;
  }
}
