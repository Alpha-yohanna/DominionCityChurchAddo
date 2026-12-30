"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, CirclePlay, House, LayoutDashboard, Megaphone, ScanLine, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "cn";

interface NavItem {
  href: string;
  label: string;
  /** For the narrow phone tab bar. */
  shortLabel?: string;
  icon: LucideIcon;
}

/** The member area pages, also listed in the landing page menu. */
export const MEMBER_LINKS: NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/announcements", label: "Announcements", shortLabel: "Updates", icon: Megaphone },
  { href: "/scan", label: "Check in", icon: ScanLine },
  { href: "/watch", label: "Media", icon: CirclePlay },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop inline navigation. */
export function MemberTopNav({ showAdmin }: { showAdmin: boolean }) {
  const pathname = usePathname();
  const items = showAdmin ? [...MEMBER_LINKS, { href: "/admin", label: "Admin", icon: LayoutDashboard }] : MEMBER_LINKS;
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(pathname, href) ? "page" : undefined}
          className={cn(
            // On tablets there isn't room for every link: these stay in the account menu.
            (href === "/profile" || (showAdmin && href === "/attendance")) && "hidden lg:block",
            "rounded-full px-2.5 py-2 text-sm whitespace-nowrap font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-brand-navy lg:px-3.5",
            isActive(pathname, href) && "bg-brand-50 text-brand hover:bg-brand-50 hover:text-brand",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Mobile bottom tab bar, always five tabs so labels fit a small phone. The last
 * one is Attendance, or Admin for admins; the rest stay in the account menu.
 */
export function MemberBottomNav({ showAdmin }: { showAdmin: boolean }) {
  const pathname = usePathname();
  const tabs = MEMBER_LINKS.slice(0, 5);
  const items = showAdmin ? [...tabs.slice(0, 4), { href: "/admin", label: "Admin", icon: LayoutDashboard }] : tabs;
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 shadow-[0_-8px_24px_-16px_rgb(6_24_61/0.25)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ href, label, shortLabel, icon: Icon }) => {
          const active = isActive(pathname, href);
          const primary = href === "/scan";
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 pt-2 pb-2.5 text-[0.7rem] font-semibold text-muted-foreground transition-colors",
                  (active || primary) && "text-brand",
                )}
              >
                <span className={cn("inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-200", active && "bg-brand-50", primary && "bg-brand text-white")}>
                  <Icon className="size-5" aria-hidden strokeWidth={active || primary ? 2.25 : 1.75} />
                </span>
                {shortLabel ?? label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
