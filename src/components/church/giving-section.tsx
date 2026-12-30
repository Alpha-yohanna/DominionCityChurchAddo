import { HandCoins, HeartHandshake, type LucideIcon } from "lucide-react";
import { CopyButton } from "@/components/shared/copy-button";
import type { GivingAccount, GivingDetails } from "@/lib/church-giving";

const ICONS: Record<GivingAccount["id"], LucideIcon> = { tithes: HandCoins, projects: HeartHandshake };

/** The church's giving details, for signed-in members. Information only: nothing is paid through the app. */
export function GivingSection({ giving: { accounts, contact } }: { giving: GivingDetails }) {
  return (
    <section id="giving" aria-labelledby="giving-heading" className="scroll-mt-24">
      <h2 id="giving-heading" className="font-heading text-xl font-bold text-brand-navy">
        Tithes, Offerings &amp; Donations
      </h2>
      {accounts.length === 0 ? (
        <div className="mt-5 flex items-center gap-4 surface p-5 sm:p-6">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
            <HandCoins className="size-5" aria-hidden />
          </span>
          <p className="leading-relaxed text-muted-foreground">
            Giving information will be available here once officially provided by the church.
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {accounts.map((a) => (
            <AccountCard key={a.id} account={a} />
          ))}
        </ul>
      )}
      {contact && (
        <p className="mt-4 text-sm text-muted-foreground">
          Questions about giving? Contact <strong className="font-semibold text-brand-navy">{contact}</strong>.
        </p>
      )}
    </section>
  );
}

function AccountCard({ account: a }: { account: GivingAccount }) {
  const Icon = ICONS[a.id];
  return (
    <li className="surface p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="font-heading font-bold text-brand-navy">{a.title}</h3>
          <p className="text-sm text-muted-foreground">{a.purpose}</p>
        </div>
      </div>
      <dl className="mt-5 grid gap-4 border-t pt-5 text-sm">
        <div>
          <dt className="text-muted-foreground">Bank</dt>
          <dd className="mt-0.5 font-semibold break-words text-brand-navy">{a.bank}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Account name</dt>
          <dd className="mt-0.5 font-semibold break-words text-brand-navy">{a.accountName}</dd>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <dt className="text-muted-foreground">Account number</dt>
            <dd className="tabular mt-0.5 text-xl font-bold break-all text-brand">{a.accountNumber}</dd>
          </div>
          <CopyButton value={a.accountNumber} label="Copy account number" />
        </div>
      </dl>
    </li>
  );
}
