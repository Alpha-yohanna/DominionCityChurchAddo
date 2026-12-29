import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, HeartHandshake, QrCode, UserRound, type LucideIcon } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { ChurchFooter } from "@/components/church/church-footer";
import { Button } from "@/components/ui/button";
import { AnnouncementCarousel } from "@/features/announcements/announcement-carousel";
import { getHomepageAnnouncements } from "@/features/announcements/queries";
import { getSessionUser } from "@/lib/auth/session";
import { CHURCH_ADDRESS, SUNDAY_SERVICES } from "@/lib/church-info";
import { formatDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";

const ALSO: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: QrCode, title: "Quick check-in", body: "Scan the service QR code at the church entrance when you arrive." },
  { icon: UserRound, title: "Your record", body: "See the services you've attended and keep your contact details current." },
  { icon: HeartHandshake, title: "Care for newcomers", body: "New here? Our welcome team will reach out at a time that suits you." },
];

const PRIMARY = "h-14 w-full px-7 font-bold sm:w-auto";
const SECONDARY = "h-14 w-full px-7 font-bold text-brand hover:bg-brand-50 hover:text-brand sm:w-auto";

async function SessionActions() {
  const user = await getSessionUser();
  if (!user) return <GuestActions />;
  return (
    <Button asChild size="lg" className={PRIMARY}>
      <Link href="/home">
        <span className="truncate">Continue as {user.firstName}</span>
        <ArrowRight data-icon="inline-end" aria-hidden />
      </Link>
    </Button>
  );
}

function GuestActions() {
  return (
    <>
      <Button asChild size="lg" className={PRIMARY}>
        <Link href="/sign-in">
          Continue as Member
          <ArrowRight data-icon="inline-end" aria-hidden />
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline" className={SECONDARY}>
        <Link href="/register">Become family</Link>
      </Button>
    </>
  );
}

/** Announcements beside the service times, or the service times alone when nothing is published. */
async function NewsAndServices() {
  const announcements = await getHomepageAnnouncements();
  const hasNews = announcements.length > 0;
  return (
    <div className={cn("mx-auto grid max-w-6xl gap-10 px-5 sm:px-8", hasNews && "lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12")}>
      {hasNews && (
        <AnnouncementCarousel
          items={announcements.map((a) => {
            const date = a.publishAt ?? a.createdAt;
            return { id: a.id, title: a.title, description: a.description, imageUrl: a.imageUrl, date, dateLabel: formatDate(date) };
          })}
        />
      )}
      <ServiceSchedule stacked={hasNews} />
    </div>
  );
}

/** One row of three from tablet width; `stacked` returns to a single column beside the carousel on desktop. */
function ServiceSchedule({ stacked }: { stacked: boolean }) {
  const cell = cn("py-5 md:px-5 md:first:pl-0 md:last:pr-0", stacked && "lg:px-0");
  const value = cn("mt-1 font-heading text-xl font-bold whitespace-nowrap text-brand-navy", !stacked && "lg:text-2xl");
  return (
    <section aria-labelledby="services-heading">
      <h2 id="services-heading" className="flex h-10 items-center font-heading text-xl font-bold text-brand-navy">
        Sunday services
      </h2>
      <dl
        className={cn(
          "mt-4 grid divide-y border-y md:grid-cols-[auto_auto_auto] md:divide-x md:divide-y-0",
          stacked ? "lg:grid-cols-1 lg:divide-x-0 lg:divide-y" : "lg:grid-cols-3",
        )}
      >
        {SUNDAY_SERVICES.map((s) => (
          <div key={s.id} className={cell}>
            <dt className="text-sm text-muted-foreground">Sunday, {s.name ?? s.label}</dt>
            <dd className={cn("tabular", value)}>
              {s.startTime} – {s.endTime}
            </dd>
          </div>
        ))}
        <div className={cell}>
          <dt className="text-sm text-muted-foreground">{CHURCH_ADDRESS.venue}</dt>
          <dd className={value}>15 Addo Road, Ajah</dd>
        </div>
      </dl>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-card">
      <header className="bg-brand text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5">
          <div className="flex items-center gap-3">
            <LogoMark onDark className="size-11 sm:size-12" />
            <p className="flex flex-col gap-1.5 leading-none whitespace-nowrap uppercase">
              <span className="font-heading text-base font-bold sm:text-lg">Dominion City</span>
              <span className="text-[0.6875rem] font-normal tracking-[0.22em] text-white/85 sm:text-xs">Addo Road</span>
            </p>
          </div>
          <Link href="/sign-in" className="-mr-2 px-2 py-2.5 text-sm font-semibold text-white hover:underline focus-visible:outline-white">
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12 lg:py-14">
          <h1 className="sr-only">Dominion City Addo Road</h1>
          <p className="max-w-lg text-[1.1875rem] leading-normal font-[550] text-balance text-brand-navy sm:text-[1.375rem] lg:max-w-2xl lg:text-[1.625rem]">
            The membership app for our church family. Check in to services, follow church news and stay connected through the
            week.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Suspense fallback={<GuestActions />}>
              <SessionActions />
            </Suspense>
          </div>
        </section>

        <NewsAndServices />

        <section aria-label="Also in the app" className="mt-12 border-t bg-background sm:mt-16">
          <ul className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 sm:py-16 md:grid-cols-3">
            {ALSO.map(({ icon: Icon, title, body }) => (
              <li key={title}>
                <Icon className="size-6 text-brand" aria-hidden />
                <h2 className="mt-4 font-heading text-lg font-bold text-brand-navy">{title}</h2>
                <p className="mt-1.5 max-w-sm text-[0.95rem] leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <ChurchFooter note="Your information is used only for church attendance and member care." />
    </div>
  );
}
