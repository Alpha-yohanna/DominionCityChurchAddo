import "server-only";
import { readAvailability, readFacebookShape, type Availability } from "@/lib/media/availability";
import { embedUrl, isSocialHost, MEDIA_PROVIDER_LABELS, resolveMediaUrl, shortMediaUrl, type MediaOrientation, type ResolvedMedia } from "@/lib/media/providers";

const TIMEOUT_MS = 6000;
const MAX_HOPS = 4;

/**
 * Follows a phone app's short link to the real video address. Only https
 * addresses on the four platforms' own domains are ever requested, so this
 * can't be used to reach anything else from the server.
 */
async function followLink(start: URL): Promise<ResolvedMedia | null> {
  let url = start;
  // Facebook forwards a post that is really a video to that video, so a post is only the answer when nothing follows it.
  let post: ResolvedMedia | null = null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (url.protocol !== "https:" || url.port || !isSocialHost(url.hostname)) return post;
    let location: string | null;
    try {
      const res = await fetch(url, { redirect: "manual", signal, cache: "no-store" });
      await res.body?.cancel();
      location = res.headers.get("location");
    } catch {
      return post;
    }
    if (!location) return post;
    try {
      url = new URL(location, url);
    } catch {
      return post;
    }
    const media = resolveMediaUrl(url.href);
    if (media && !media.post) return media;
    post = media ?? post;
  }
  return post;
}

/** The supported video or post behind a pasted link, following the link when needed. */
export async function findMedia(input: string): Promise<ResolvedMedia | null> {
  const direct = resolveMediaUrl(input);
  if (direct?.post) return (await followLink(new URL(direct.canonicalUrl))) ?? direct;
  if (direct) return direct;
  const short = shortMediaUrl(input);
  return short ? followLink(short) : null;
}

export interface MediaDetails {
  title: string | null;
  /** Something the administrator should know before publishing. */
  warning: string | null;
  /** The video's real shape, when the platform says more than the link does. */
  orientation?: MediaOrientation | null;
}

/**
 * Whether Instagram or Facebook will show something here, read from the same
 * official player page a visitor's browser would load. Anything unexpected
 * (a redesign, a sign-in page, no answer) is "unknown", never a refusal.
 */
export async function checkAvailability(
  media: ResolvedMedia,
  timeoutMs = TIMEOUT_MS,
): Promise<{ availability: Availability; orientation?: MediaOrientation | null }> {
  if (media.provider !== "instagram" && media.provider !== "facebook") return { availability: "unknown" };
  try {
    const res = await fetch(embedUrl(media, { origin: "" })!, {
      headers: { "Accept-Language": "en" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return { availability: "unknown" };
    const html = await res.text();
    return {
      availability: readAvailability(media.provider, html),
      orientation: media.provider === "facebook" && !media.post ? readFacebookShape(html) : null,
    };
  } catch {
    return { availability: "unknown" };
  }
}

/**
 * Finds out what it can about a link before it is published. Never blocks
 * saving: no answer means no title and no warning. Only YouTube gives titles
 * without a registered app.
 */
export async function lookUpDetails(media: ResolvedMedia): Promise<MediaDetails> {
  const none: MediaDetails = { title: null, warning: null };
  if (media.provider === "instagram" || media.provider === "facebook") {
    const name = MEDIA_PROVIDER_LABELS[media.provider];
    const { availability, orientation } = await checkAvailability(media);
    if (availability === "removed") {
      return { title: null, warning: `${name} says this doesn't exist or isn't public, so it won't show here. Check the link and that the post is public.` };
    }
    if (availability === "blocked") {
      return {
        title: null,
        warning: `${name} doesn't let this video play on other websites, usually because of its music. It won't play here. Use another copy, such as the YouTube one or an .mp4 file.`,
      };
    }
    return { ...none, orientation };
  }
  if (media.provider !== "youtube") return none;
  try {
    const page = encodeURIComponent(`https://www.youtube.com/watch?v=${media.id}`);
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${page}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) {
      return {
        title: null,
        warning:
          "YouTube says this video is private or doesn't allow embedding, so it won't play here yet. If it's your video: YouTube Studio > Content > the video > Show more > tick “Allow embedding”.",
      };
    }
    if (res.status === 400 || res.status === 404) {
      return { title: null, warning: "This video wasn't found. It may be private, deleted or mistyped." };
    }
    if (!res.ok) return none;
    const data: unknown = await res.json();
    const title = data && typeof data === "object" && "title" in data && typeof data.title === "string" ? data.title.trim() : "";
    return { title: title.slice(0, 120) || null, warning: null };
  } catch {
    return none;
  }
}
