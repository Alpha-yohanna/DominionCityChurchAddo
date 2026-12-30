import type { MediaOrientation } from "./providers";

export type Availability = "playable" | "blocked" | "removed" | "unknown";

/**
 * Reads Instagram's or Facebook's official player page (in English) for its
 * own refusal. Only clear refusals count; everything else is left to the player.
 */
export function readAvailability(provider: "instagram" | "facebook", html: string): Availability {
  if (provider === "instagram") {
    if (html.includes("EmbedBrokenMedia")) return "removed";
    // Reels with licensed music come without a playable file, only a "Watch on Instagram" button.
    if (html.includes("Watch on Instagram") && !html.includes("video_url")) return "blocked";
    return html.includes("data-media-type=") ? "playable" : "unknown";
  }
  const text = html.replaceAll("&#039;", "'");
  if (text.includes("This video can't be embedded")) return "blocked";
  if (text.includes("This video may no longer exist") || text.includes("This Facebook post is no longer available")) return "removed";
  return "unknown";
}

/** The shape of a playable Facebook video, whose link doesn't say; null when the page doesn't either. */
export function readFacebookShape(html: string): MediaOrientation | null {
  const width = Number(/data-video-width="(\d+)"/.exec(html)?.[1]);
  const height = Number(/data-video-height="(\d+)"/.exec(html)?.[1]);
  return width > 0 && height > 0 ? (height > width ? "portrait" : "landscape") : null;
}
