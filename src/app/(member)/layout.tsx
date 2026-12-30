import type { ReactNode } from "react";
import { Suspense } from "react";
import { ChurchFooter } from "@/components/church/church-footer";
import { MemberHeader, SessionChrome } from "@/components/layout/member-chrome";

export default function MemberLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip">
      <MemberHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10 sm:pb-20">{children}</main>
      {/* Extra space on phones keeps the last line clear of the bottom navigation. */}
      <ChurchFooter className="pb-20 md:pb-0" containerClassName="max-w-5xl px-4 sm:px-6" />
      <Suspense fallback={null}>
        <SessionChrome slot="bottom" />
      </Suspense>
    </div>
  );
}
