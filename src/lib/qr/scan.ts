/** Shared by the browser scanner and its tests: no server-only imports here. */

const LOCAL_HOST = /^(localhost|127(\.\d+){3}|\[::1\]|0\.0\.0\.0)$/i;

/** A QR code pointing at the admin's own computer can't be opened by a phone. */
export function isLocalOnlyUrl(url: string): boolean {
  try {
    return LOCAL_HOST.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Reads the check-in token out of a scanned QR code, or returns null when it
 * isn't one of ours. Only the token is kept and the app builds its own path
 * from it, so a hostile QR code can never send a member to another website.
 * Whether the token is genuine and current is decided by the server.
 */
export function parseCheckInQr(text: string): string | null {
  if (text.length > 512) return null;
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  return /^\/c\/([A-Za-z0-9_-]{43})\/?$/.exec(url.pathname)?.[1] ?? null;
}
