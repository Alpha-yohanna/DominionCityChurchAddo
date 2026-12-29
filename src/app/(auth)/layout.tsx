import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SUNDAY_SERVICES } from "@/lib/church-info";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <aside className="flex flex-col justify-between bg-brand px-5 py-4 text-white sm:px-8 lg:sticky lg:top-0 lg:h-dvh lg:p-12 xl:p-16">
        <Link href="/" className="w-fit focus-visible:outline-white">
          <Logo tone="light" />
        </Link>
        <div className="hidden lg:block">
          <p className="display-type text-[min(6.4vw,6rem)]" aria-hidden>
            Welcome
            <span className="block text-brand-200">home</span>
          </p>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">
            One account for service check-in, church updates and staying connected with the Addo Road family.
          </p>
        </div>
        <dl className="hidden gap-10 border-t border-white/20 pt-6 lg:flex">
          {SUNDAY_SERVICES.map((s) => (
            <div key={s.id}>
              <dt className="text-sm text-white/70">Sunday, {s.label}</dt>
              <dd className="tabular mt-0.5 font-heading text-lg font-bold">
                {s.startTime} – {s.endTime}
              </dd>
            </div>
          ))}
        </dl>
      </aside>

      <main className="flex flex-col bg-card px-5 pt-10 pb-12 sm:px-8 sm:pt-16 lg:justify-center lg:px-16 lg:py-12">
        <div className="mx-auto w-full max-w-[26rem]">{children}</div>
      </main>
    </div>
  );
}
