/**
 * Whether the current video was opened by pressing something in the app. If so,
 * "Back" can return to the exact page and position it came from, and playback
 * may start by itself. After a refresh or from a shared link this is false.
 */
let opened = false;

export function markOpenedInApp() {
  opened = true;
}

export function wasOpenedInApp() {
  return opened;
}
