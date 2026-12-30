import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MediaForm } from "@/features/media/media-form";
import { requireCapability } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Add video" };

export default async function NewMediaPage() {
  await requireCapability("announcements:manage", "/admin/media/new");
  return (
    <div className="space-y-6">
      <Link href="/admin/media" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> All videos
      </Link>
      <PageHeader title="Add video" />
      <MediaForm />
    </div>
  );
}
