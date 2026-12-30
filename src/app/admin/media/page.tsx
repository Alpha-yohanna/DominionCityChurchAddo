import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUp, CirclePlay, EyeOff, Pencil, Play, Plus, Send, Trash2 } from "lucide-react";
import { ActionButton } from "@/components/shared/action-button";
import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deleteMediaAction, moveMediaAction, setMediaPublishedAction } from "@/features/media/actions";
import { MediaThumb } from "@/features/media/media-card";
import { requireCapability, toActor } from "@/lib/auth/session";
import { DataAccessError, getRepository } from "@/lib/data";
import { MEDIA_CATEGORY_LABELS } from "@/lib/domain/labels";
import type { MediaItem } from "@/lib/domain/types";
import { resolveMediaUrl } from "@/lib/media/providers";

export const metadata: Metadata = { title: "Media Centre" };

export default async function MediaAdminPage() {
  const user = await requireCapability("announcements:manage", "/admin/media");
  let items: MediaItem[];
  try {
    items = await getRepository().listAllMedia(toActor(user));
  } catch (err) {
    // "invalid" on a read means the media_items table isn't in the database yet.
    if (!(err instanceof DataAccessError) || err.code !== "invalid") throw err;
    return (
      <div className="space-y-6">
        <PageHeader title="Media Centre" />
        <FormAlert tone="info">
          The Media Centre needs a one-time database update before videos can be added: run{" "}
          <code className="break-all">supabase/migrations/20261229120000_media_centre.sql</code>. Everything else in the app works as usual.
        </FormAlert>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Media Centre"
        description="Videos appear in this order at /watch. Members and visitors watch them without leaving the site."
        actions={
          <Button asChild>
            <Link href="/admin/media/new">
              <Plus data-icon="inline-start" aria-hidden />
              Add video
            </Link>
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={CirclePlay} title="No videos yet" description="Add one by pasting its YouTube, TikTok, Instagram or Facebook link." />
      ) : (
        <ol className="divide-y overflow-hidden surface">
          {items.map((m, i) => (
            <li key={m.id} className="flex flex-col gap-4 px-4 py-4 sm:px-5 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-muted sm:w-32">
                  <MediaThumb item={m} sizes="128px" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold break-words text-brand-navy">{m.title}</p>
                  <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
                    {resolveMediaUrl(m.sourceUrl)?.label ?? "Unsupported link"} · {MEDIA_CATEGORY_LABELS[m.category]}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge variant={m.published ? "success" : "neutral"}>{m.published ? "Published" : "Not published"}</Badge>
                    {m.featured && <Badge variant="info">Featured</Badge>}
                    {m.onHomepage && <Badge variant="info">Homepage</Badge>}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <ActionButton
                  size="icon-sm"
                  variant="outline"
                  aria-label={`Move “${m.title}” up`}
                  disabled={i === 0}
                  action={moveMediaAction.bind(null, m.id, "up")}
                >
                  <ArrowUp aria-hidden />
                </ActionButton>
                <ActionButton
                  size="icon-sm"
                  variant="outline"
                  aria-label={`Move “${m.title}” down`}
                  disabled={i === items.length - 1}
                  action={moveMediaAction.bind(null, m.id, "down")}
                >
                  <ArrowDown aria-hidden />
                </ActionButton>
                {m.published && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/watch/${m.id}`}>
                      <Play aria-hidden /> Watch
                    </Link>
                  </Button>
                )}
                <Button asChild size="sm" variant="outline">
                  <Link href={`/admin/media/${m.id}`}>
                    <Pencil aria-hidden /> Edit
                  </Link>
                </Button>
                <ActionButton size="sm" variant="ghost" action={setMediaPublishedAction.bind(null, m.id, !m.published)}>
                  {m.published ? <EyeOff aria-hidden /> : <Send aria-hidden />}
                  {m.published ? "Unpublish" : "Publish"}
                </ActionButton>
                <ActionButton
                  size="sm"
                  variant="ghost"
                  action={deleteMediaAction.bind(null, m.id)}
                  confirm={{
                    title: "Delete this video?",
                    description: `“${m.title}” will be removed from the Media Centre. The original on its own platform isn't touched.`,
                    confirmLabel: "Delete",
                    destructive: true,
                  }}
                >
                  <Trash2 aria-hidden /> Delete
                </ActionButton>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
