import { PlayerError } from "@/features/media/media-player";

/** Deleted, unpublished or mistyped videos: explained in place, with the site's navigation still there. */
export default function VideoNotFound() {
  return <PlayerError message="It may have been removed from the Media Centre, or the link may be out of date." />;
}
