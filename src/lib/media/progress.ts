/**
 * "Continue watching": how far this browser got through each video. Kept on the
 * device only (localStorage), never sent to the server or tied to an account.
 */

export interface WatchProgress {
  /** Seconds. */
  time: number;
  duration: number;
  at: number;
}

const KEY = "dc-watch-progress";
const MAX_VIDEOS = 20;
/** Too early to be worth resuming, or close enough to the end to count as watched. */
const MIN_SECONDS = 15;
const FINISHED = 0.95;

type Saved = Record<string, WatchProgress>;

const isProgress = (v: unknown): v is WatchProgress =>
  !!v && typeof v === "object" && ["time", "duration", "at"].every((k) => Number.isFinite((v as Record<string, unknown>)[k]));

export function parseProgress(raw: string | null): Saved {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object") return {};
    return Object.fromEntries(Object.entries(data).filter(([, v]) => isProgress(v)));
  } catch {
    return {};
  }
}

/** The saved list after one more reading. Finished and barely started videos are dropped. */
export function withProgress(saved: Saved, id: string, time: number, duration: number, at: number): Saved {
  const next = { ...saved };
  delete next[id];
  if (duration > 0 && time >= MIN_SECONDS && time < duration * FINISHED) next[id] = { time, duration, at };
  return Object.fromEntries(
    Object.entries(next)
      .sort(([, a], [, b]) => b.at - a.at)
      .slice(0, MAX_VIDEOS),
  );
}

export function readProgressRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage is blocked in some private windows
  }
}

export function saveProgress(id: string, time: number, duration: number) {
  try {
    localStorage.setItem(KEY, JSON.stringify(withProgress(parseProgress(readProgressRaw()), id, time, duration, Date.now())));
  } catch {
    // Not being able to remember the position is not worth interrupting a video for.
  }
}

/** 75 -> "1:15", 3725 -> "1:02:05" */
export function formatPosition(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(sec).padStart(2, "0")}`;
}
