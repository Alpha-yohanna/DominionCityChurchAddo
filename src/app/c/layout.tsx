import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function CheckInLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex justify-center bg-brand px-4 py-4">
        <Link href="/" aria-label="Dominion City Addo Road home">
          <Logo tone="light" />
        </Link>
      </header>
      <main className="mx-auto w-full rise max-w-md flex-1 px-4 py-6 sm:py-12">{children}</main>
    </div>
  );
}
