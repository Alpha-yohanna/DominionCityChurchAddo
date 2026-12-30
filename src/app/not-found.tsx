import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <Logo className="mb-10" />
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand">
        <Compass className="size-5" aria-hidden />
      </span>
      <h1 className="display-type text-[2rem] text-brand-navy">We couldn&apos;t find that page</h1>
      <p className="mt-3 max-w-sm leading-relaxed text-muted-foreground">
        The link may be out of date, or the page may have moved.
      </p>
      <Button asChild size="lg" className="mt-7">
        <Link href="/">Go to the start page</Link>
      </Button>
    </main>
  );
}
