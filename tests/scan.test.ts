import { describe, expect, it } from "vitest";
import { isLocalOnlyUrl, parseCheckInQr } from "@/lib/qr/scan";
import { deriveQrToken } from "@/lib/qr/token";
import { newPasswordSchema, recoveryCredentialSchema } from "@/lib/validation/auth";

const token = deriveQrToken("6b3f1c0e-5a43-4d0e-9d6d-0d3b0f6b8f11");

describe("parseCheckInQr", () => {
  it("reads the token from a printed check-in link", () => {
    expect(parseCheckInQr(`https://members.example.org/c/${token}`)).toBe(token);
    expect(parseCheckInQr(` https://members.example.org/c/${token}/ `)).toBe(token);
  });

  it.each([
    ["other text", "hello"],
    ["another website", "https://evil.example/login"],
    ["a script link", `javascript:alert(1)//c/${token}`],
    ["a shortened token", `https://members.example.org/c/${token.slice(0, 42)}`],
    ["a lengthened token", `https://members.example.org/c/${token}A`],
    ["a deeper path", `https://members.example.org/x/c/${token}`],
    ["a very long value", `https://members.example.org/c/${token}?${"a".repeat(600)}`],
  ])("rejects %s", (_label, text) => {
    expect(parseCheckInQr(text)).toBeNull();
  });
});

describe("isLocalOnlyUrl", () => {
  it("flags codes a phone could never open", () => {
    for (const u of ["http://localhost:3000/c/x", "http://127.0.0.1/c/x", "http://[::1]:3000/"]) expect(isLocalOnlyUrl(u)).toBe(true);
    for (const u of ["https://members.example.org/c/x", "http://192.168.1.20:3000/", "nonsense"]) expect(isLocalOnlyUrl(u)).toBe(false);
  });
});

describe("password recovery input", () => {
  it("applies the registration password rules and requires a match", () => {
    expect(newPasswordSchema.safeParse({ password: "Grace2027", confirmPassword: "Grace2027" }).success).toBe(true);
    expect(newPasswordSchema.safeParse({ password: "Grace2027", confirmPassword: "Grace2028" }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: "short1", confirmPassword: "short1" }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: "lettersonly", confirmPassword: "lettersonly" }).success).toBe(false);
  });

  it("accepts either link format and nothing else", () => {
    expect(recoveryCredentialSchema.safeParse({ tokenHash: `pkce_${"a1".repeat(28)}` }).success).toBe(true);
    expect(recoveryCredentialSchema.safeParse({ code: "6b3f1c0e-5a43-4d0e-9d6d-0d3b0f6b8f11" }).success).toBe(true);
    for (const bad of [{}, { tokenHash: "" }, { tokenHash: ["a"] }, { code: "<script>alert(1)</script>" }]) {
      expect(recoveryCredentialSchema.safeParse(bad).success).toBe(false);
    }
  });
});
