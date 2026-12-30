import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, HeartHandshake, QrCode, UserRound, type LucideIcon } from "lucide-react";
import { Skyline } from "@/components/brand/skyline";
import { ChurchFooter } from "@/components/church/church-footer";
import { InfoTicker } from "@/components/church/info-ticker";
import { LandingHeader } from "@/components/layout/landing-header";
import { Button } from "@/components/ui/button";
import { AnnouncementCarousel } from "@/features/announcements/announcement-carousel";
import { getHomepageAnnouncements } from "@/features/announcements/queries";
import { MediaCard } from "@/features/media/media-card";
import { getPublishedMedia } from "@/features/media/queries";
import { getSessionUser } from "@/lib/auth/session";
import { getPublishedGivingIds } from "@/lib/church-giving";
import { CHURCH_ADDRESS, DIRECTIONS_URL, SUNDAY_SERVICES } from "@/lib/church-info";
import { formatDate } from "@/lib/datetime";
import { buildTickerMessages } from "@/lib/ticker-messages";

const ALSO: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: QrCode, title: "Quick check-in", body: "Scan the service QR code at the church entrance when you arrive." },
  { icon: UserRound, title: "Your record", body: "See the services you've attended and keep your contact details current." },
  { icon: HeartHandshake, title: "Care for newcomers", body: "New here? Our welcome team will reach out at a time that suits you." },
];

/* Side by side from 360px; on the narrowest phones, one above the other at equal width. */
const ACTION = "h-12 px-4 text-sm font-bold lg:px-6 lg:text-[0.9375rem]";
const SECONDARY = `${ACTION} border-brand/30 text-brand hover:border-brand hover:bg-brand-50 hover:text-brand`;

async function SessionHeader() {
  return <LandingHeader signedIn={!!(await getSessionUser())} />;
}

async function SessionActions() {
  const user = await getSessionUser();
  if (!user) return <GuestActions />;
  return (
    <Button asChild size="lg" className={`${ACTION} max-w-full`}>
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
      <Button asChild size="lg" className={ACTION}>
        <Link href="/sign-in">
          Continue as Member
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline" className={SECONDARY}>
        <Link href="/register">Become Family</Link>
      </Button>
    </>
  );
}

/** Public version of the moving bar: it never carries account details, even for a signed-in member. */
function PublicTicker({ announcements }: { announcements: ReadonlyArray<{ id: string; title: string }> }) {
  return <InfoTicker messages={buildTickerMessages({ audience: "public", published: getPublishedGivingIds() }, announcements)} />;
}

async function PublicTickerWithNews() {
  return <PublicTicker announcements={await getHomepageAnnouncements()} />;
}

/** Shown only when something is published; the page is complete without it. */
async function ChurchNews() {
  const announcements = await getHomepageAnnouncements();
  if (announcements.length === 0) return null;
  return (
    <div className="reveal mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
      <AnnouncementCarousel
        items={announcements.map((a) => {
          const date = a.publishAt ?? a.createdAt;
          return { id: a.id, title: a.title, description: a.description, imageUrl: a.imageUrl, date, dateLabel: formatDate(date) };
        })}
      />
    </div>
  );
}

/** Videos the church chose for this page; nothing at all until there is one. */
async function HomepageVideos() {
  const videos = (await getPublishedMedia()).items.filter((m) => m.onHomepage).slice(0, 3);
  if (videos.length === 0) return null;
  return (
    <section aria-labelledby="videos-heading" className="border-t">
      <div className="reveal mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <h2 id="videos-heading" className="display-type text-[1.875rem] text-brand-navy sm:text-4xl">
            Watch
          </h2>
          <Link href="/watch" className="inline-flex items-center gap-1.5 py-1.5 text-sm font-semibold text-brand hover:underline">
            Media Centre <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((item) => (
            <li key={item.id}>
              <MediaCard item={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** In the same blue as the main button, so the two read as one. */
function ServicePanel() {
  return (
    <section
      id="sunday-services"
      aria-labelledby="services-heading"
      className="rise @container relative isolate scroll-mt-6 overflow-hidden rounded-2xl bg-brand text-white shadow-lift"
      style={{ "--i": 2 } as CSSProperties}
    >
      <Skyline className="-z-10" />
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5 @sm:px-7 @sm:pt-6">
        <h2 id="services-heading" className="font-heading text-lg font-bold text-white @sm:text-xl">
          Sunday Services
        </h2>
        <p className="text-[0.8125rem] font-medium whitespace-nowrap text-white/80">Every Sunday</p>
      </div>
      <dl className="mt-4 divide-y divide-white/15 border-y border-white/15">
        {SUNDAY_SERVICES.map((s) => (
          <div key={s.id} className="flex flex-col gap-1.5 px-5 py-4 @sm:flex-row @sm:items-center @sm:justify-between @sm:gap-4 @sm:px-7">
            <dt>
              <span className="block text-[0.8125rem] font-medium text-white/80">{s.label}</span>
              {s.name && <span className="mt-0.5 block font-semibold">{s.name}</span>}
            </dt>
            <dd className="tabular font-heading text-lg leading-tight font-bold whitespace-nowrap">
              {s.startTime} – {s.endTime}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-3 px-5 py-4 @sm:px-7 @sm:py-5">
        <p className="text-[0.8125rem] leading-relaxed text-white/80">
          <strong className="block text-sm font-semibold text-white">{CHURCH_ADDRESS.venue}</strong>
          15 Addo Road, Ajah
        </p>
        <Button asChild className="h-11 bg-white px-3.5 text-brand shadow-none hover:bg-brand-100">
          <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
            Directions
            <ArrowUpRight data-icon="inline-end" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-card">
      <Suspense fallback={<LandingHeader />}>
        <SessionHeader />
      </Suspense>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-9 px-4 pt-9 pb-12 sm:px-8 sm:pt-12 sm:pb-16 md:grid-cols-2 md:gap-10 lg:gap-16 lg:pt-16 lg:pb-20">
          <div>
            <h1 className="rise display-type text-[2.125rem] text-brand sm:text-[2.5rem] lg:text-[2.875rem]">
              Welcome home<span className="sr-only"> to Dominion City Addo Road, Lagos</span>
            </h1>
            <p
              className="rise mt-3.5 max-w-md text-[1.1875rem] leading-normal font-medium text-pretty text-brand-navy lg:text-xl lg:leading-normal"
              style={{ "--i": 1 } as CSSProperties}
            >
              The membership app for our church family. Check in to services, follow church news and stay connected through the
              week.
            </p>
            <div className="rise mt-6 flex w-52 flex-col gap-2.5 min-[360px]:w-auto min-[360px]:flex-row min-[360px]:flex-wrap sm:mt-7 lg:gap-3" style={{ "--i": 2 } as CSSProperties}>
              <Suspense fallback={<GuestActions />}>
                <SessionActions />
              </Suspense>
            </div>
          </div>
          <ServicePanel />
        </section>

        {/*
          Announcements and videos are cached for only a minute, so Next.js leaves them out of the page's instant shell.
          Each needs its own boundary, or opening this page from another would wait for the database. The bar shows its
          other messages meanwhile, at the same height; the two sections below it may have nothing to show at all.
        */}
        <Suspense fallback={<PublicTicker announcements={[]} />}>
          <PublicTickerWithNews />
        </Suspense>
        <Suspense>
          <ChurchNews />
        </Suspense>
        <Suspense>
          <HomepageVideos />
        </Suspense>

        <section aria-labelledby="app-heading" className="border-t bg-background">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16 lg:py-24">
            <h2 id="app-heading" className="display-type max-w-xs text-[1.875rem] text-brand-navy sm:text-4xl">
              Church life, close at hand
            </h2>
            <ul className="divide-y border-y">
              {ALSO.map(({ icon: Icon, title, body }) => (
                <li key={title} className="reveal flex gap-5 py-7 sm:gap-7 sm:py-8">
                  <Icon className="mt-0.5 size-6 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
                  <div>
                    <h3 className="font-heading text-lg font-bold text-brand-navy">{title}</h3>
                    <p className="mt-1.5 max-w-md leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <ChurchFooter note="Your information is used only for church attendance and member care." />
    </div>
  );
}
