import Image from "next/image";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { formatDate } from "@/lib/datetime";
import type { Announcement } from "@/lib/domain/types";

export function FlyerImage({ announcement, sizes, priority }: { announcement: Announcement; sizes: string; priority?: boolean }) {
  if (!announcement.imageUrl) return null;
  return (
    <Image
      src={announcement.imageUrl}
      alt={`Flyer: ${announcement.title}`}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover"
    />
  );
}

export function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  return (
    <Link
      href={`/announcements/${announcement.id}`}
      className="group surface surface-link flex flex-col overflow-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      {announcement.imageUrl && (
        <div className="relative aspect-[16/9] overflow-hidden bg-muted">
          <FlyerImage announcement={announcement} sizes="(min-width: 768px) 360px, 100vw" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        {!announcement.imageUrl && <Megaphone className="mb-4 size-5 text-brand" aria-hidden />}
        <p className="text-xs text-muted-foreground">{formatDate(announcement.publishAt ?? announcement.createdAt)}</p>
        <h3 className="mt-1.5 font-heading text-[1.0625rem] leading-snug font-bold text-brand-navy transition-colors group-hover:text-brand">{announcement.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{announcement.description}</p>
      </div>
    </Link>
  );
}
