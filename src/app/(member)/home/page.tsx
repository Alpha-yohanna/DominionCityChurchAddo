import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { ArrowRight, CalendarDays, CircleCheckBig, Clock, Megaphone, ScanLine } from "lucide-react";
import { Skyline } from "@/components/brand/skyline";
import { GivingSection } from "@/components/church/giving-section";
import { InfoTicker } from "@/components/church/info-ticker";
import { SundayServiceSchedule } from "@/components/church/sunday-service-schedule";
import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form-alert";
import { DateTile } from "@/components/shared/date-tile";
import { WindowStateBadge } from "@/components/shared/status-badges";
import { Button } from "@/components/ui/button";
import { AnnouncementCard } from "@/features/announcements/announcement-card";
import { getLiveAnnouncements } from "@/features/announcements/queries";
import { can } from "@/lib/auth/permissions";
import { requireMember, toActor } from "@/lib/auth/session";
import { getGivingDetails } from "@/lib/church-giving";
import { getRepository } from "@/lib/data";
import { formatDate, formatTime, formatTimeRange, greetingFor, relativeDayLabel } from "@/lib/datetime";
import { getCheckInWindowState } from "@/lib/domain/rules";
import { SERVICE_TYPE_LABELS } from "@/lib/domain/labels";
import { buildTickerMessages } from "@/lib/ticker-messages";

export const metadata: Metadata = { title: "Home" };

/** Shown after someone without an admin role tries to open /admin. */
async function NoAdminRoleNotice({ searchParams, email }: Pick<PageProps<"/home">, "searchParams"> & { email: string }) {
  if ((await searchParams).notice !== "no-admin-role") return null;
  return (
    <FormAlert tone="info">
      You&apos;re signed in as <strong className="font-semibold break-all">{email}</strong>, but this account doesn&apos;t
      have an admin role, so the Admin Dashboard can&apos;t be opened. A Super Administrator can assign one.
    </FormAlert>
  );
}

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const user = await requireMember("/home");
  const actor = toActor(user);
  const repo = getRepository();
  const now = new Date();

  const [upcoming, announcements, recent] = await Promise.all([
    repo.getUpcomingServices(now, 3),
    getLiveAnnouncements(4),
    repo.listOwnAttendance(actor, 3),
  ]);

  const current = upcoming.find((s) => getCheckInWindowState(s, now) === "open") ?? null;
  const currentAttendance = current ? await repo.getOwnAttendanceForService(actor, current.id) : null;
  const nextService = upcoming.find((s) => s.id !== current?.id) ?? null;

  const giving = getGivingDetails(user);

  return (
    <div className="space-y-8">
      {/* Full width, directly under the header: it steps out of the page's side and top padding. */}
      <InfoTicker
        className="-mt-8 ml-[calc(50%-50vw)] w-screen sm:-mt-10"
        messages={buildTickerMessages({ audience: "member", accounts: giving.accounts }, announcements)}
      />
      {!can(user.roles, "admin:access") && (
        <Suspense fallback={null}>
          <NoAdminRoleNotice searchParams={searchParams} email={user.email} />
        </Suspense>
      )}
      <section className="rise">
        <h1 className="display-type text-[2.25rem] break-words text-brand-navy sm:text-[2.75rem]">
          {greetingFor(now)}, {user.firstName}
        </h1>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-8 lg:gap-y-10">
        <div className="rise min-w-0 space-y-6" style={{ "--i": 1 } as CSSProperties}>
          {current ? (
            <section aria-labelledby="checkin-heading" className="relative isolate overflow-hidden rounded-3xl bg-brand text-white shadow-lift">
              <Skyline className="-z-10" />
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white/80">Happening now</p>
                  {!currentAttendance && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium">
                      <span className="size-1.5 rounded-full bg-[#4ade80]" aria-hidden /> Check-in open
                    </span>
                  )}
                </div>
                <h2 id="checkin-heading" className="mt-5 display-type text-[2rem] text-white sm:text-4xl">
                  {current.title}
                </h2>
                <p className="mt-2 text-white/85">
                  {relativeDayLabel(current.startsAt, now)} · {formatTimeRange(current.startsAt, current.endsAt)}
                </p>
              </div>
              <div className="border-t border-white/15 px-6 py-5 sm:px-8">
                {currentAttendance ? (
                  <p className="flex items-center gap-2.5 text-sm">
                    <CircleCheckBig className="size-5 text-[#4ade80]" aria-hidden />
                    You checked in at <strong className="font-semibold">{formatTime(currentAttendance.checkedInAt)}</strong>. God bless
                    you!
                  </p>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                    <p className="text-sm text-white/85">Scan the service QR code at the entrance to check in.</p>
                    <Button asChild size="lg" className="shrink-0 bg-white font-bold text-brand hover:bg-brand-100">
                      <Link href="/scan">
                        <ScanLine data-icon="inline-start" aria-hidden />
                        Scan to check in
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <section className="surface p-6">
              <h2 className="font-heading text-xl font-bold text-brand-navy">Service check-in</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                There&apos;s no service open for check-in right now. When you arrive for a service, scan the QR code at the
                entrance to check in.
              </p>
            </section>
          )}

          <SundayServiceSchedule variant="compact" />

        </div>

        <aside className="rise space-y-6 lg:row-span-2" style={{ "--i": 2 } as CSSProperties}>
          <section className="surface p-5 sm:p-6">
            <h2 className="font-heading font-bold text-brand-navy">Next service</h2>
            {nextService ? (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-4 pb-1">
                  <DateTile iso={nextService.startsAt} />
                  <div className="min-w-0">
                    <p className="font-semibold text-brand-navy">{nextService.title}</p>
                    <p className="text-sm text-muted-foreground">{SERVICE_TYPE_LABELS[nextService.serviceType]}</p>
                  </div>
                </div>
                <p className="flex items-center gap-2 text-sm text-brand-navy">
                  <CalendarDays className="size-4 text-brand" aria-hidden />
                  {relativeDayLabel(nextService.startsAt, now)}
                </p>
                <p className="flex items-center gap-2 text-sm text-brand-navy">
                  <Clock className="size-4 text-brand" aria-hidden />
                  {formatTimeRange(nextService.startsAt, nextService.endsAt)}
                </p>
                <div className="pt-1">
                  <WindowStateBadge state={getCheckInWindowState(nextService, now)} />
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">The next service will be listed here once it&apos;s scheduled.</p>
            )}
          </section>

          <section className="surface p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-brand-navy">Your recent attendance</h2>
              <Link href="/attendance" className="inline-flex items-center gap-1 py-1.5 text-sm font-semibold text-brand hover:underline">
                View all <ArrowRight className="size-3" aria-hidden />
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Your check-ins will appear here.</p>
            ) : (
              <ul className="mt-3 divide-y">
                {recent.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-brand-navy">{r.service.title}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(r.service.startsAt)}</span>
                    </span>
                    <CircleCheckBig className="size-4 shrink-0 text-success" aria-label="Attended" />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        <div className="min-w-0">
          <section aria-labelledby="ann-heading">
            <div className="mt-4 mb-5 flex items-center justify-between lg:mt-0">
              <h2 id="ann-heading" className="font-heading text-xl font-bold text-brand-navy">
                Church updates
              </h2>
              <Link href="/announcements" className="inline-flex items-center gap-1 py-1.5 text-sm font-semibold text-brand hover:underline">
                View all <ArrowRight className="size-3" aria-hidden />
              </Link>
            </div>
            {announcements.length === 0 ? (
              <EmptyState icon={Megaphone} title="No announcements right now" description="New updates and weekly flyers will appear here." />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {announcements.map((a) => (
                  <AnnouncementCard key={a.id} announcement={a} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <GivingSection giving={giving} />
    </div>
  );
}
