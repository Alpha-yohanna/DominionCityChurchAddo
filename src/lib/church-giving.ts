import "server-only";
import type { SessionUser } from "@/lib/domain/types";

/**
 * CHURCH GIVING DETAILS: the only place they are kept.
 *
 * Fill these in only with details confirmed by the church. Leave a value as ""
 * until then: an account is shown only when its bank, account name and account
 * number are all filled in, and "coming soon" wording is used otherwise.
 *
 * These are for signed-in members. This file is server-only, and account
 * details are read through getGivingDetails(), which needs the signed-in user,
 * so they are never part of a public page.
 */
const CHURCH_GIVING: { accounts: readonly GivingAccount[]; contact: string } = {
  accounts: [
    {
      id: "tithes",
      title: "Tithes and Offerings",
      purpose: "For your tithes and offerings.",
      bank: "",
      accountName: "",
      accountNumber: "",
    },
    {
      id: "projects",
      title: "Church Donations and Projects",
      purpose: "For donations and church projects.",
      bank: "",
      accountName: "",
      accountNumber: "",
    },
  ],
  /** Phone or WhatsApp number for questions about giving. */
  contact: "",
};

export interface GivingAccount {
  id: "tithes" | "projects";
  title: string;
  purpose: string;
  bank: string;
  accountName: string;
  accountNumber: string;
}

export interface GivingDetails {
  accounts: GivingAccount[];
  contact: string | null;
}

/** Accounts with every detail filled in; a half-finished one is never shown. */
export function completeAccounts(accounts: readonly GivingAccount[]): GivingAccount[] {
  return accounts
    .map((a) => ({ ...a, bank: a.bank.trim(), accountName: a.accountName.trim(), accountNumber: a.accountNumber.trim() }))
    .filter((a) => a.bank && a.accountName && a.accountNumber);
}

/** Full details, for signed-in members only. */
export function getGivingDetails(member: SessionUser): GivingDetails {
  if (!member.emailVerified || !member.profileComplete) return { accounts: [], contact: null };
  return { accounts: completeAccounts(CHURCH_GIVING.accounts), contact: CHURCH_GIVING.contact.trim() || null };
}

/** For public pages: which accounts exist, without any of their details. */
export function getPublishedGivingIds(): GivingAccount["id"][] {
  return completeAccounts(CHURCH_GIVING.accounts).map((a) => a.id);
}
