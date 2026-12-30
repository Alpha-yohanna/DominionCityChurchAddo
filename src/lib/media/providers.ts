/**
 * Turns a pasted link into a supported video, or nothing. Every player address
 * in the app is built here from a validated identifier, so whatever an
 * administrator pastes is never placed on a page as it is.
 */

export const MEDIA_PROVIDERS = ["youtube", "tiktok", "instagram", "facebook", "file"] as const;
export type MediaProvider = (typeof MEDIA_PROVIDERS)[number];

export type MediaOrientation = "landscape" | "portrait";

export interface ResolvedMedia {
  provider: MediaProvider;
  /** What the link is, in words: "YouTube Short", "Instagram Reel"... */
  label: string;
  /** Video id or Instagram shortcode. For files, the address itself. */
  id: string;
  /** Tidy form of the link, without tracking parameters. This is what gets stored. */
  canonicalUrl: string;
  /** Best guess at the shape; administrators can correct it. */
  orientation: MediaOrientation;
  /** Only YouTube has a permanent public cover address. */
  thumbnailUrl: string | null;
  /** A Facebook photo or post, which has its own official player. */
  post?: true;
}

export const MEDIA_PROVIDER_LABELS: Record<MediaProvider, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  file: "Church video",
};

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com"]);
const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com"]);
const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com", "m.instagram.com"]);
const FACEBOOK_HOSTS = new Set(["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "business.facebook.com"]);

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const TIKTOK_ID = /^\d{15,21}$/;
const INSTAGRAM_CODE = /^[A-Za-z0-9_-]{5,40}$/;
const FACEBOOK_ID = /^\d{5,20}$/;
/** Newer Facebook posts have an id such as pfbid02abc... */
const FACEBOOK_POST_ID = /^(\d{5,20}|pfbid[A-Za-z0-9]{20,100})$/;
const FACEBOOK_PAGE = /^[A-Za-z0-9.-]{1,80}$/;
const FILE_PATH = /\.(mp4|m4v|webm)$/i;
/** A public domain name: no IP address, "localhost" or bare machine name. */
const PUBLIC_HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

const MAX_LENGTH = 500;

/** An https link with nothing unusual about it (no sign-in details or port), or null. */
function parse(input: string): URL | null {
  const text = input.trim();
  if (!text || text.length > 2000) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.protocol === "http:") url.protocol = "https:";
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  return url;
}

const segments = (url: URL) => url.pathname.split("/").filter(Boolean);

function youtube(url: URL): ResolvedMedia | null {
  const [first, second] = segments(url);
  let id: string | null | undefined;
  let kind: "video" | "short" | "live" = "video";
  if (url.hostname === "youtu.be") id = first;
  else if (first === "watch") id = url.searchParams.get("v");
  else if (first === "shorts") [id, kind] = [second, "short"];
  else if (first === "live") [id, kind] = [second, "live"];
  else if (first === "embed" || first === "v") id = second;
  if (!id || !YOUTUBE_ID.test(id)) return null;
  return {
    provider: "youtube",
    label: { video: "YouTube video", short: "YouTube Short", live: "YouTube live or recorded service" }[kind],
    id,
    canonicalUrl: `https://www.youtube.com/${{ video: "watch?v=", short: "shorts/", live: "live/" }[kind]}${id}`,
    orientation: kind === "short" ? "portrait" : "landscape",
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

function tiktok(url: URL): ResolvedMedia | null {
  const parts = segments(url);
  const user = /^@[A-Za-z0-9._]{1,40}$/.test(parts[0] ?? "") ? parts[0] : null;
  let id: string | undefined;
  if (user && parts[1] === "video") id = parts[2];
  else if (parts[0] === "player" || parts[0] === "embed") id = parts.at(-1);
  else if (parts[0] === "v") id = parts[1]?.replace(/\.html$/, "");
  if (!id || !TIKTOK_ID.test(id)) return null;
  return {
    provider: "tiktok",
    label: "TikTok video",
    id,
    canonicalUrl: user ? `https://www.tiktok.com/${user}/video/${id}` : `https://www.tiktok.com/player/v1/${id}`,
    orientation: "portrait",
    thumbnailUrl: null,
  };
}

function instagram(url: URL): ResolvedMedia | null {
  const parts = segments(url);
  // Links copied from a profile carry the account name first: /name/reel/CODE/
  const at = ["reel", "reels", "p", "tv"].includes(parts[0]) ? 0 : 1;
  const [type, code] = parts.slice(at);
  if (parts[0] === "share" || !["reel", "reels", "p", "tv"].includes(type) || !INSTAGRAM_CODE.test(code ?? "")) return null;
  const reel = type === "reel" || type === "reels";
  return {
    provider: "instagram",
    label: reel ? "Instagram Reel" : "Instagram post",
    id: code,
    canonicalUrl: `https://www.instagram.com/${reel ? "reel" : "p"}/${code}/`,
    orientation: "portrait",
    thumbnailUrl: null,
  };
}

function facebook(url: URL): ResolvedMedia | null {
  const parts = segments(url);
  const v = url.searchParams.get("v");
  let id: string | null | undefined;
  let kind: "video" | "reel" | "live" = "video";
  let canonical: string | null = null;
  if (parts[0] === "reel") [id, kind] = [parts[1], "reel"];
  else if (parts[0] === "watch") {
    id = v;
    if (parts[1] === "live") kind = "live";
  } else if (parts[0] === "live") [id, kind] = [v, "live"];
  else if (parts[0] === "video.php") id = v;
  else if (parts[1] === "videos" && FACEBOOK_PAGE.test(parts[0])) {
    // /page/videos/ID/ or /page/videos/some-title/ID/
    id = parts.at(-1);
    canonical = `https://www.facebook.com/${parts[0]}/videos/${id}/`;
  }
  else return facebookPost(url, parts);
  if (!id || !FACEBOOK_ID.test(id)) return null;
  canonical ??= kind === "reel" ? `https://www.facebook.com/reel/${id}/` : `https://www.facebook.com/${kind === "live" ? "watch/live/" : "watch/"}?v=${id}`;
  return {
    provider: "facebook",
    label: { video: "Facebook video", reel: "Facebook Reel", live: "Facebook Live" }[kind],
    id,
    canonicalUrl: canonical,
    orientation: kind === "reel" ? "portrait" : "landscape",
    thumbnailUrl: null,
  };
}

function facebookPost(url: URL, parts: string[]): ResolvedMedia | null {
  let id: string | null | undefined;
  let canonicalUrl: string;
  let photo = false;
  if (parts[0] === "photo" || parts[0] === "photo.php" || parts[1] === "photos") {
    // /photo/?fbid=ID or /page/photos/album/ID/
    id = parts[1] === "photos" ? parts.at(-1) : url.searchParams.get("fbid");
    if (!id || !FACEBOOK_ID.test(id)) return null;
    canonicalUrl = `https://www.facebook.com/photo/?fbid=${id}`;
    photo = true;
  } else if (parts[1] === "posts" && FACEBOOK_PAGE.test(parts[0])) {
    // /page/posts/ID or /page/posts/some-title/ID/
    id = parts.at(-1);
    canonicalUrl = `https://www.facebook.com/${parts[0]}/posts/${id}`;
  } else if (parts[0] === "permalink.php" || parts[0] === "story.php") {
    id = url.searchParams.get("story_fbid");
    const page = url.searchParams.get("id") ?? "";
    if (!FACEBOOK_ID.test(page)) return null;
    canonicalUrl = `https://www.facebook.com/permalink.php?story_fbid=${id}&id=${page}`;
  } else return null;
  if (!id || !FACEBOOK_POST_ID.test(id)) return null;
  return { provider: "facebook", label: photo ? "Facebook photo" : "Facebook post", id, canonicalUrl, orientation: "portrait", thumbnailUrl: null, post: true };
}

function file(url: URL): ResolvedMedia | null {
  if (!PUBLIC_HOST.test(url.hostname) || !FILE_PATH.test(url.pathname)) return null;
  url.hash = "";
  return { provider: "file", label: "Video file", id: url.href, canonicalUrl: url.href, orientation: "landscape", thumbnailUrl: null };
}

const SOCIAL_DOMAIN = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|fb\.com)$/;

/** The video a link points to, or null when it isn't a supported format. */
export function resolveMediaUrl(input: string): ResolvedMedia | null {
  const url = parse(input);
  if (!url) return null;
  const host = url.hostname;
  let media: ResolvedMedia | null = null;
  if (host === "youtu.be" || YOUTUBE_HOSTS.has(host)) media = youtube(url);
  else if (TIKTOK_HOSTS.has(host)) media = tiktok(url);
  else if (INSTAGRAM_HOSTS.has(host)) media = instagram(url);
  else if (FACEBOOK_HOSTS.has(host)) media = facebook(url);
  else if (!SOCIAL_DOMAIN.test(host)) media = file(url);
  return media && media.canonicalUrl.length <= MAX_LENGTH ? media : null;
}

/**
 * The short links phone apps share (vm.tiktok.com/..., fb.watch/...). They hide
 * the real address, so the server has to follow them once before saving.
 */
export function shortMediaUrl(input: string): URL | null {
  const url = parse(input);
  if (!url) return null;
  const [first, second, third] = segments(url);
  const short =
    (["vm.tiktok.com", "vt.tiktok.com", "fb.watch"].includes(url.hostname) && first) ||
    (TIKTOK_HOSTS.has(url.hostname) && first === "t" && second) ||
    (FACEBOOK_HOSTS.has(url.hostname) && first === "share" && second) ||
    (INSTAGRAM_HOSTS.has(url.hostname) && first === "share" && (third || second));
  return short ? url : null;
}

/** Hosts a short link may pass through while it is being followed. */
export function isSocialHost(hostname: string): boolean {
  return SOCIAL_DOMAIN.test(hostname);
}

/** Address of the platform's official player. Null for files, which use the browser's own player. */
export function embedUrl(media: ResolvedMedia, opts: { origin: string; autoplay?: boolean; start?: number }): string | null {
  const auto = opts.autoplay ? "1" : "0";
  switch (media.provider) {
    case "youtube": {
      const q = new URLSearchParams({ enablejsapi: "1", origin: opts.origin, playsinline: "1", rel: "0", autoplay: auto });
      if (opts.start) q.set("start", String(Math.floor(opts.start)));
      return `https://www.youtube-nocookie.com/embed/${media.id}?${q}`;
    }
    case "tiktok":
      return `https://www.tiktok.com/player/v1/${media.id}?${new URLSearchParams({ rel: "0", autoplay: auto })}`;
    case "instagram":
      return `${media.canonicalUrl}embed/`;
    case "facebook":
      if (media.post) return `https://www.facebook.com/plugins/post.php?${new URLSearchParams({ href: media.canonicalUrl, show_text: "true" })}`;
      return `https://www.facebook.com/plugins/video.php?${new URLSearchParams({ href: media.canonicalUrl, show_text: "false" })}`;
    case "file":
      return null;
  }
}
