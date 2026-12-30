import { CHURCH_ADDRESS, DIRECTIONS_URL, LIVE_PATH, SUNDAY_SERVICES } from "@/lib/church-info";
import type { GivingAccount } from "@/lib/church-giving";

export interface TickerMessage {
  id: string;
  label: string;
  detail: string;
  /** In-app path, #section or full web address. Plain text when absent. */
  href?: string;
}

type Giving =
  /** Signed-in members: complete accounts, details included. */
  | { audience: "member"; accounts: readonly GivingAccount[] }
  /** Everyone else: only which accounts exist. */
  | { audience: "public"; published: readonly GivingAccount["id"][] };

const GIVING = [
  { id: "tithes", label: "Tithes & Offerings", pending: "Giving information coming soon" },
  { id: "projects", label: "Support Church Projects", pending: "Details will be announced" },
] as const;

function givingMessage({ id, label, pending }: (typeof GIVING)[number], giving: Giving): TickerMessage {
  if (giving.audience === "member") {
    const account = giving.accounts.find((a) => a.id === id);
    const detail = account ? `${account.bank} ${account.accountNumber}, ${account.accountName}` : pending;
    return { id, label, detail, href: "#giving" };
  }
  // A visitor is not sent to sign in just to read "coming soon".
  if (!giving.published.includes(id)) return { id, label, detail: pending };
  return { id, label, detail: "Sign in for giving details", href: "/home#giving" };
}

/** What the moving information bar says, in order. Everything comes from existing church information. */
export function buildTickerMessages(giving: Giving, announcements: ReadonlyArray<{ id: string; title: string }>): TickerMessage[] {
  return [
    ...SUNDAY_SERVICES.map((s) => ({ id: s.id, label: s.name ?? s.label, detail: `${s.day} ${s.startTime} – ${s.endTime}` })),
    ...GIVING.map((g) => givingMessage(g, giving)),
    { id: "youtube", label: "Watch live", detail: "On this site", href: LIVE_PATH },
    {
      id: "address",
      label: CHURCH_ADDRESS.venue,
      detail: `${CHURCH_ADDRESS.lines[1]}, ${CHURCH_ADDRESS.lines[2]}`,
      href: DIRECTIONS_URL,
    },
    ...announcements.map((a) => ({ id: a.id, label: "Church news", detail: a.title, href: `/announcements/${a.id}` })),
  ];
}
