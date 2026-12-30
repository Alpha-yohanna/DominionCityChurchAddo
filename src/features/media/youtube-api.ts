/** The parts of YouTube's official IFrame Player API used here (developers.google.com/youtube/iframe_api_reference). */
export interface YouTubePlayer {
  getPlayerState(): number;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

interface YouTubeApi {
  Player: new (
    frame: HTMLIFrameElement,
    options: { events: { onReady: () => void; onError: (e: { data: number }) => void } },
  ) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: Partial<YouTubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loading: Promise<YouTubeApi> | null = null;

/** Loaded the first time a YouTube video is opened, and only then. */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT as YouTubeApi);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTubeApi);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("YouTube's player script could not be loaded"));
    };
    document.head.append(script);
  });
  return loading;
}
