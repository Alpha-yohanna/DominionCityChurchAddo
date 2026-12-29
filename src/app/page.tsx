import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Check, HeartHandshake, Megaphone, QrCode, UserRound, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ChurchFooter } from "@/components/church/church-footer";
import { Button } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth/session";
import { CHURCH_ADDRESS, SUNDAY_SERVICES } from "@/lib/church-info";

const STEPS = [
  { title: "Find the code", body: "Each service has its own QR code, displayed at the entrance." },
  { title: "Scan it", body: "Use the scanner in this app or your phone's camera. Both work." },
  { title: "Tap once", body: "You're checked in, and your attendance is saved to your record." },
];

const ALSO: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: Megaphone, title: "Church updates", body: "Weekly flyers, programme changes and announcements in one place." },
  { icon: UserRound, title: "Your record", body: "See the services you've attended and keep your contact details current." },
  { icon: HeartHandshake, title: "Care for newcomers", body: "New here? Our welcome team will reach out at a time that suits you." },
];

const PRIMARY = "h-14 w-full bg-white px-7 font-bold text-brand hover:bg-brand-100 sm:w-auto";
const SECONDARY = "h-14 w-full border-white/35 bg-transparent px-7 font-bold text-white hover:bg-white/10 hover:text-white sm:w-auto";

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

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col bg-card">
      <main className="flex-1">
        <div className="bg-brand text-white">
          <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
            <Logo tone="light" />
            <Link href="/sign-in" className="-mr-2 px-2 py-2.5 text-sm font-semibold text-white hover:underline focus-visible:outline-white">
              Sign in
            </Link>
          </header>

          <section className="mx-auto max-w-6xl px-5 pt-12 pb-10 sm:px-8 sm:pt-20 lg:pt-24">
            <h1 className="display-type text-[12.8vw] whitespace-nowrap text-white sm:text-[9.6vw] lg:text-[min(9.4vw,7.6rem)]">
              <span className="block sm:inline">Dominion</span> <span className="block sm:inline">City</span>
              <span className="block text-brand-200">Addo Road</span>
            </h1>
            <div className="mt-8 grid gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
              <p className="max-w-xl text-lg leading-relaxed text-white/85 sm:text-xl">
                The membership app for our church family. Check in to services, follow church news and stay connected through
                the week.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Suspense fallback={<GuestActions />}>
                  <SessionActions />
                </Suspense>
              </div>
            </div>
          </section>
        </div>

        <section aria-label="Sunday services" className="bg-brand-navy text-white">
          <dl className="mx-auto grid max-w-6xl px-5 sm:px-8 md:grid-cols-3 md:divide-x md:divide-white/15">
            {SUNDAY_SERVICES.map((s) => (
              <div key={s.id} className="border-b border-white/15 py-5 md:border-b-0 md:py-7 md:pr-6 md:not-first:pl-6">
                <dt className="text-sm text-white/70">Sunday, {s.name ?? s.label}</dt>
                <dd className="tabular mt-1 font-heading text-2xl font-bold">
                  {s.startTime} – {s.endTime}
                </dd>
              </div>
            ))}
            <div className="py-5 md:py-7 md:pl-6">
              <dt className="text-sm text-white/70">{CHURCH_ADDRESS.venue}</dt>
              <dd className="mt-1 font-heading text-2xl font-bold">15 Addo Road, Ajah</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="checkin-heading" className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center lg:gap-20">
          <div>
            <h2 id="checkin-heading" className="font-heading text-4xl leading-[1.05] font-extrabold text-brand-navy sm:text-5xl">
              Arrive. Scan. Worship.
            </h2>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              No forms and no queue at the door. Checking in takes a few seconds.
            </p>
            <ol className="mt-10 border-t">
              {STEPS.map(({ title, body }, i) => (
                <li key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] border-b py-5 sm:grid-cols-[3.5rem_10rem_minmax(0,1fr)] sm:items-baseline">
                  <span className="tabular font-heading text-xl font-extrabold text-brand" aria-hidden>
                    {i + 1}
                  </span>
                  <h3 className="font-heading text-xl font-bold text-brand-navy">{title}</h3>
                  <p className="col-start-2 mt-1 text-[0.95rem] leading-relaxed text-muted-foreground sm:col-start-3 sm:mt-0">{body}</p>
                </li>
              ))}
            </ol>
          </div>
          <ScanIllustration />
        </section>

        <section aria-label="Also in the app" className="border-t bg-background">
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

/** What a member sees: the scanner frame, then the confirmation. Decorative. */
function ScanIllustration() {
  const corner = "absolute size-9 border-white";
  return (
    <div aria-hidden className="mx-auto w-full max-w-[22rem] overflow-hidden rounded-xl bg-brand text-white">
      <div className="flex items-center justify-center px-10 pt-12 pb-10">
        <div className="relative flex aspect-square w-full max-w-52 items-center justify-center">
          <span className={`${corner} top-0 left-0 border-t-4 border-l-4`} />
          <span className={`${corner} top-0 right-0 border-t-4 border-r-4`} />
          <span className={`${corner} bottom-0 left-0 border-b-4 border-l-4`} />
          <span className={`${corner} right-0 bottom-0 border-r-4 border-b-4`} />
          <QrCode className="size-28" strokeWidth={1.25} />
        </div>
      </div>
      <div className="flex items-center gap-3.5 bg-brand-navy px-6 py-5">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-brand">
          <Check className="size-5" strokeWidth={3} />
        </span>
        <span>
          <span className="block font-heading font-bold">You&apos;re checked in</span>
          <span className="block text-sm text-white/70">Sunday Service</span>
        </span>
      </div>
    </div>
  );
}
