import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Skyline } from "@/components/brand/skyline";
import { SUNDAY_SERVICES } from "@/lib/church-info";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] bg-card lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <aside className="relative isolate flex flex-col justify-between overflow-hidden bg-brand px-5 py-4 text-white sm:px-8 lg:sticky lg:top-4 lg:m-4 lg:mr-0 lg:h-[calc(100dvh-2rem)] lg:rounded-3xl lg:p-12 xl:p-14">
        <Skyline className="bottom-32 -z-10 hidden h-44 lg:block" />
        <Link
          href="/"
          aria-label="Dominion City Addo Road, go to the homepage"
          className="w-fit rounded-lg transition-opacity hover:opacity-85 focus-visible:outline-white"
        >
          <Logo tone="light" />
        </Link>
        <div className="hidden lg:block">
          <p className="rise display-type text-6xl xl:text-7xl" aria-hidden>
            Welcome home
          </p>
          <p className="mt-6 max-w-sm text-lg leading-relaxed text-white/85">
            One account for service check-in, church updates and staying connected with the Addo Road family.
          </p>
        </div>
        <dl className="hidden gap-10 border-t border-white/20 pt-6 lg:flex">
          {SUNDAY_SERVICES.map((s) => (
            <div key={s.id}>
              <dt className="text-sm text-white/70">{s.name ?? s.label}</dt>
              <dd className="tabular mt-0.5 font-heading text-lg font-bold">
                {s.startTime} – {s.endTime}
              </dd>
            </div>
          ))}
        </dl>
      </aside>

      <main className="flex flex-col px-5 pt-10 pb-12 sm:px-8 sm:pt-16 lg:justify-center lg:px-16 lg:py-12">
        <div className="rise mx-auto w-full max-w-[26rem]">{children}</div>
      </main>
    </div>
  );
}
