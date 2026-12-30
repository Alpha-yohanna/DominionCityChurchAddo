"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CalendarDays, Menu, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { MEMBER_LINKS } from "@/components/layout/member-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/** Header of the public landing page: church branding, Sign In and the menu. */
export function LandingHeader({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <header className="border-b bg-card shadow-[0_1px_12px_rgb(6_24_61/0.05)]">
      <div className="mx-auto flex h-17 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:h-19 sm:px-8">
        <Logo location="Addo Road, Lagos" className="gap-2.5 sm:gap-3" />
        <div className="-mr-2.5 flex items-center sm:gap-2">
          <Link
            href={signedIn ? "/home" : "/sign-in"}
            className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-bold whitespace-nowrap text-brand transition-colors hover:bg-brand-50 sm:px-4 sm:text-[0.9375rem]"
          >
            {signedIn ? "My Home" : "Sign In"}
          </Link>
          <LandingMenu signedIn={signedIn} />
        </div>
      </div>
    </header>
  );
}

function LandingMenu({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const toServices = useRef(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="inline-flex size-11 items-center justify-center rounded-lg text-brand transition-colors hover:bg-brand-50"
        aria-label="Open menu"
      >
        <Menu className="size-6" strokeWidth={2.25} aria-hidden />
      </SheetTrigger>
      <SheetContent
        className="w-[min(20rem,86vw)] gap-0 overflow-y-auto"
        onCloseAutoFocus={(e) => {
          // Returning focus to the menu button would scroll straight back to the top.
          if (!toServices.current) return;
          toServices.current = false;
          e.preventDefault();
          document.getElementById("sunday-services")?.scrollIntoView();
        }}
      >
        <SheetTitle className="px-6 pt-5 text-brand-navy">Menu</SheetTitle>
        <SheetDescription className="px-6 pt-1 pr-14">
          {signedIn ? "Go to any part of the app." : "The Media Centre is open to everyone. Members' pages ask you to sign in first."}
        </SheetDescription>
        <nav aria-label="Main" className="mt-5 border-t px-3 py-3">
          <ul>
            <MenuItem
              href="/#sunday-services"
              label="Sunday services"
              icon={CalendarDays}
              onNavigate={() => {
                toServices.current = true;
                close();
              }}
            />
            {MEMBER_LINKS.map((item) => (
              <MenuItem key={item.href} {...item} onNavigate={close} />
            ))}
          </ul>
        </nav>
        {!signedIn && (
          <div className="mt-auto grid gap-2.5 border-t p-5">
            <Button asChild size="lg">
              <Link href="/sign-in" onClick={close}>
                Sign In
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="text-brand">
              <Link href="/register" onClick={close}>
                Become Family
              </Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function MenuItem({ href, label, icon: Icon, onNavigate }: { href: string; label: string; icon: LucideIcon; onNavigate: () => void }) {
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        className="flex min-h-12 items-center gap-3.5 rounded-lg px-3 text-[0.9375rem] font-semibold text-brand-navy transition-colors hover:bg-brand-50 hover:text-brand"
      >
        <Icon className="size-5 text-brand" strokeWidth={1.9} aria-hidden />
        {label}
      </Link>
    </li>
  );
}
