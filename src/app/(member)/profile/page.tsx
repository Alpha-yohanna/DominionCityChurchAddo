import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Skyline } from "@/components/brand/skyline";
import { PageHeader } from "@/components/shared/page-header";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ProfileForm } from "@/features/auth/profile-form";
import { requireMember, toActor } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import { formatDate } from "@/lib/datetime";
import { initials } from "@/lib/domain/rules";
import { GENDER_LABELS, ROLE_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "My profile" };

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words text-brand-navy">{value}</dd>
    </div>
  );
}

export default async function ProfilePage() {
  const user = await requireMember("/profile");
  const profile = await getRepository().getOwnProfile(toActor(user));

  return (
    <div className="space-y-8">
      <PageHeader title="My profile" description="Keep your contact details up to date so the church can reach you." />

      <section aria-label="Your membership" className="relative isolate overflow-hidden rounded-3xl bg-brand p-6 text-white shadow-lift sm:p-8">
        <Skyline className="-z-10" />
        <div className="flex items-center gap-5">
          <span
            aria-hidden
            className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-white font-heading text-xl font-extrabold text-brand sm:size-20 sm:text-2xl"
          >
            {initials(user)}
          </span>
          <div className="min-w-0">
            <p className="font-heading text-xl leading-tight font-bold break-words sm:text-2xl">
              {user.firstName} {user.lastName}
            </p>
            <p className="mt-1 truncate text-sm text-white/80">{user.email}</p>
          </div>
        </div>
        {user.roles.length > 0 && (
          <ul aria-label="Church roles" className="mt-5 flex flex-wrap gap-2">
            {user.roles.map((r) => (
              <li key={r}>
                <Badge className="h-6 bg-white/15 px-2.5 text-white">{ROLE_LABELS[r]}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="surface p-5 sm:p-6">
          <h2 className="mb-5 font-heading text-lg font-bold text-brand-navy">Contact details</h2>
          <ProfileForm
            defaults={{
              firstName: profile?.firstName ?? user.firstName,
              lastName: profile?.lastName ?? user.lastName,
              phone: profile?.phone ?? "",
            }}
          />
        </section>

        <aside className="space-y-6">
          <section className="surface px-5 py-2">
            <dl className="divide-y">
              <Detail label="Date of birth" value={formatDate(profile?.dateOfBirth ? `${profile.dateOfBirth}T12:00:00Z` : null)} />
              <Detail label="Gender" value={profile?.gender ? GENDER_LABELS[profile.gender] : "—"} />
              <Detail label="First visit" value={formatDate(profile?.firstSeenAt)} />
            </dl>
            <p className="pb-3 text-xs text-muted-foreground">
              To change your email, date of birth or gender, please speak to the church office.
            </p>
          </section>

          <SignOutButton className="h-12 w-full justify-center rounded-lg border bg-card font-semibold text-destructive transition-colors hover:border-destructive/30 hover:bg-danger-soft" />
        </aside>
      </div>
    </div>
  );
}
