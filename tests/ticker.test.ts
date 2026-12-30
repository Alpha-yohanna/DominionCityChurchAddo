import { describe, expect, it } from "vitest";
import { completeAccounts, getGivingDetails, getPublishedGivingIds, type GivingAccount } from "@/lib/church-giving";
import { buildTickerMessages } from "@/lib/ticker-messages";
import type { SessionUser } from "@/lib/domain/types";

const member: SessionUser = { id: "m", email: "m@example.test", firstName: "A", lastName: "B", emailVerified: true, profileComplete: true, roles: [] };
const filled: GivingAccount = { id: "tithes", title: "T", purpose: "P", bank: "TEST-BANK", accountName: "TEST-NAME", accountNumber: "TEST-NUMBER" };
const news = [{ id: "n1", title: "Prayer night" }];

describe("church giving details", () => {
  it("shows nothing until the church provides an account", () => {
    expect(getGivingDetails(member)).toEqual({ accounts: [], contact: null });
    expect(getPublishedGivingIds()).toEqual([]);
  });

  it("leaves out an account with any detail missing", () => {
    expect(completeAccounts([filled])).toHaveLength(1);
    for (const key of ["bank", "accountName", "accountNumber"] as const) expect(completeAccounts([{ ...filled, [key]: "  " }])).toEqual([]);
  });
});

describe("moving information bar", () => {
  it("keeps the agreed order", () => {
    const ids = buildTickerMessages({ audience: "member", accounts: [] }, news).map((m) => m.id);
    expect(ids).toEqual(["first", "second", "tithes", "projects", "youtube", "address", "n1"]);
  });

  it("uses neutral wording while details are blank", () => {
    const text = JSON.stringify(buildTickerMessages({ audience: "public", published: [] }, []));
    expect(text).toContain("Giving information coming soon");
    expect(text).toContain("Details will be announced");
  });

  it("gives account details to members, and only a sign-in prompt to the public", () => {
    expect(JSON.stringify(buildTickerMessages({ audience: "member", accounts: [filled] }, []))).toContain("TEST-NUMBER");
    const tithes = buildTickerMessages({ audience: "public", published: ["tithes"] }, []).find((m) => m.id === "tithes");
    expect(tithes).toMatchObject({ detail: "Sign in for giving details", href: "/home#giving" });
  });
});
