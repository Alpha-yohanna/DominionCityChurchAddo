import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getRepository } from "@/lib/data";

export const ANNOUNCEMENTS_TAG = "announcements";

const HOMEPAGE_LIMIT = 6;

/**
 * Live announcements are public church information (no member data), so they
 * are cached on the server and shared across members. Admin changes call
 * updateTag(ANNOUNCEMENTS_TAG); scheduled publish/expiry is picked up within
 * the one-minute revalidation window.
 */
export async function getLiveAnnouncements(limit = 12) {
  "use cache";
  cacheTag(ANNOUNCEMENTS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  return getRepository().listLiveAnnouncements(new Date(), limit);
}

/**
 * For the public homepage, which must still load when the database can't be
 * reached. The failure is caught inside the cached function so that the empty
 * result expires after a minute like any other.
 */
export async function getHomepageAnnouncements() {
  "use cache";
  cacheTag(ANNOUNCEMENTS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  try {
    return await getRepository().listLiveAnnouncements(new Date(), HOMEPAGE_LIMIT);
  } catch (err) {
    unstable_rethrow(err);
    console.error("Homepage announcements could not be loaded", err);
    return [];
  }
}

export async function getLiveAnnouncement(id: string) {
  "use cache";
  cacheTag(ANNOUNCEMENTS_TAG);
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  return getRepository().getLiveAnnouncement(id, new Date());
}
