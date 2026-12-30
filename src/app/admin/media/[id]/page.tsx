import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MediaForm } from "@/features/media/media-form";
import { requireCapability, toActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";

export const metadata: Metadata = { title: "Edit video" };

export default async function EditMediaPage({ params }: PageProps<"/admin/media/[id]">) {
  const { id } = await params;
  const user = await requireCapability("announcements:manage", `/admin/media/${id}`);
  const m = await getRepository().getMedia(toActor(user), id);
  if (!m) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/media" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> All videos
      </Link>
      <PageHeader title="Edit video" />
      <MediaForm
        id={m.id}
        currentImageUrl={m.imageUrl}
        defaults={{
          sourceUrl: m.sourceUrl,
          title: m.title,
          description: m.description,
          category: m.category,
          orientation: m.orientation,
          featured: m.featured ? "1" : "0",
          onHomepage: m.onHomepage ? "1" : "0",
          published: m.published ? "1" : "0",
        }}
      />
    </div>
  );
}
