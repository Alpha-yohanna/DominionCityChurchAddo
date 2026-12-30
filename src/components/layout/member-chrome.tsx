import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { MemberBottomNav, MemberTopNav } from "@/components/layout/member-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { can } from "@/lib/auth/permissions";
import { getSessionUser } from "@/lib/auth/session";
import { initials } from "@/lib/domain/rules";

/** Session-dependent chrome streams in; the shell itself renders instantly. */
export async function SessionChrome({ slot }: { slot: "top" | "menu" | "bottom" }) {
  const user = await getSessionUser();
  const showAdmin = !!user && can(user.roles, "admin:access");
  if (slot === "top") return <MemberTopNav showAdmin={showAdmin} />;
  if (slot === "bottom") return <MemberBottomNav showAdmin={showAdmin} />;
  if (!user) return null;
  return (
    <UserMenu
      name={`${user.firstName} ${user.lastName}`}
      email={user.email}
      initials={initials(user)}
      showAdmin={showAdmin}
    />
  );
}

/** Header of every signed-in page, including the Media Centre. */
export function MemberHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/home" aria-label="Home">
          <Logo />
        </Link>
        <Suspense fallback={<div className="hidden md:block" />}>
          <SessionChrome slot="top" />
        </Suspense>
        <Suspense fallback={<span className="size-10 rounded-full bg-muted" />}>
          <SessionChrome slot="menu" />
        </Suspense>
      </div>
    </header>
  );
}
