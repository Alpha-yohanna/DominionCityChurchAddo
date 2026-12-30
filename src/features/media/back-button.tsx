"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { wasOpenedInApp } from "./opened-in-app";

/** Closes the video: back to the exact place it was opened from, or to the Media Centre. */
export function BackButton() {
  const router = useRouter();
  return (
    <Link
      href="/watch"
      onNavigate={(e) => {
        if (!wasOpenedInApp()) return;
        e.preventDefault();
        router.back();
      }}
      className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-brand hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Back to videos
    </Link>
  );
}
