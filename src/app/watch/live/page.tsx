import type { Metadata } from "next";
import { BackButton } from "@/features/media/back-button";
import { MediaPlayer } from "@/features/media/media-player";
import { LIVE_STREAM_URL } from "@/lib/church-info";

export const metadata: Metadata = {
  title: "Watch live",
  description: "Dominion City Addo Road services, live and recorded.",
};

/** The church's YouTube service link (church-info.ts), played on this site. Needs no database record. */
export default function WatchLivePage() {
  return (
    <div>
      <BackButton />
      <article className="mt-3">
        <MediaPlayer item={{ id: "live", title: "Live service", sourceUrl: LIVE_STREAM_URL, orientation: "landscape" }} originalUrl={LIVE_STREAM_URL} />
        <h1 className="mt-6 display-type text-[1.75rem] text-brand-navy sm:text-4xl">Watch live</h1>
        <p className="mt-2.5 text-sm text-muted-foreground">The church&apos;s live service, from YouTube.</p>
      </article>
    </div>
  );
}
