import type { ReactNode } from "react";
import { Suspense } from "react";
import { ChurchFooter } from "@/components/church/church-footer";
import { LandingHeader } from "@/components/layout/landing-header";
import { MemberHeader, SessionChrome } from "@/components/layout/member-chrome";
import { getSessionUser } from "@/lib/auth/session";

/** Members keep their usual navigation; visitors get the public header. */
async function Header() {
  return (await getSessionUser()) ? <MemberHeader /> : <LandingHeader />;
}

async function BottomBar() {
  return (await getSessionUser()) ? <SessionChrome slot="bottom" /> : null;
}

/** The Media Centre is public, like the announcements on the homepage. */
export default function WatchLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <Suspense fallback={<div className="h-16 border-b bg-card" />}>
        <Header />
      </Suspense>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10 sm:pb-20">{children}</main>
      <ChurchFooter className="pb-20 md:pb-0" containerClassName="max-w-5xl px-4 sm:px-6" />
      <Suspense fallback={null}>
        <BottomBar />
      </Suspense>
    </div>
  );
}
