"use server";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { failure, invalid, type ActionResult } from "@/lib/actions";
import { appOrigin } from "@/lib/app-origin";
import { getSessionUser, toActor } from "@/lib/auth/session";
import { isPreviewMode } from "@/lib/config";
import { getAuthService, getRepository } from "@/lib/data";
import { hashQrToken, isWellFormedQrToken } from "@/lib/qr/token";
import { safeNextPath, withNext } from "@/lib/safe-redirect";
import {
  emailSchema,
  newPasswordSchema,
  otpSchema,
  profileCompletionSchema,
  profileUpdateSchema,
  recoveryCredentialSchema,
  registerSchema,
  signInSchema,
} from "@/lib/validation/auth";
import { PREVIEW_OTP_COOKIE, RECOVERY_COOKIE } from "./constants";

type Redirect = { redirectTo: string };

/** Preview only: hand the generated OTP to the verify page without putting it in the URL. */
async function stashPreviewCode(code: string | undefined) {
  if (!code || !isPreviewMode()) return;
  (await cookies()).set(PREVIEW_OTP_COOKIE, code, { httpOnly: true, sameSite: "strict", path: "/verify", maxAge: 600 });
}

export async function registerAction(raw: unknown, next?: string): Promise<ActionResult<Redirect>> {
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const { firstName, lastName, email, phone, password } = parsed.data;
    const res = await getAuthService().signUp({ firstName, lastName, email, phone, password });
    if (!res.ok) {
      return {
        ok: false,
        error: res.error === "rate_limited" ? "Too many attempts. Please wait a few minutes and try again." : "We couldn't create your account right now. Please try again.",
      };
    }
    await stashPreviewCode(res.previewCode);
    return { ok: true, data: { redirectTo: withNext(`/verify?email=${encodeURIComponent(email)}`, next) } };
  } catch (err) {
    return failure(err);
  }
}

export async function verifyOtpAction(raw: unknown, next?: string): Promise<ActionResult<Redirect>> {
  const parsed = otpSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const res = await getAuthService().verifyEmailOtp(parsed.data.email, parsed.data.token);
    if (!res.ok) {
      if (res.error === "unavailable") {
        return { ok: false, error: "We couldn't check your code right now. Please try again shortly." };
      }
      return {
        ok: false,
        error: res.error === "rate_limited" ? "Too many attempts. Please wait a few minutes." : "That code is incorrect or has expired. Check the code or request a new one.",
        fieldErrors: { token: "Incorrect or expired code" },
      };
    }
    (await cookies()).delete({ name: PREVIEW_OTP_COOKIE, path: "/verify" });
    const target = res.user.profileComplete ? safeNextPath(next) : withNext("/onboarding", next);
    return { ok: true, data: { redirectTo: target } };
  } catch (err) {
    return failure(err);
  }
}

export async function resendOtpAction(email: string): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  try {
    const res = await getAuthService().resendEmailOtp(parsed.data);
    if (!res.ok) return { ok: false, error: "Please wait a few minutes before requesting another code." };
    await stashPreviewCode(res.previewCode);
    return { ok: true, message: "If an unverified account uses this email, a new code is on its way. Already verified? Sign in instead." };
  } catch (err) {
    return failure(err);
  }
}

export async function signInAction(raw: unknown, next?: string): Promise<ActionResult<Redirect>> {
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const auth = getAuthService();
    const res = await auth.signIn(parsed.data.email, parsed.data.password);
    if (!res.ok) {
      if (res.error === "email_not_verified") {
        const resent = await auth.resendEmailOtp(parsed.data.email);
        await stashPreviewCode(resent.previewCode);
        return { ok: true, data: { redirectTo: withNext(`/verify?email=${encodeURIComponent(parsed.data.email)}`, next) } };
      }
      const messages = {
        invalid_credentials: "The email or password is incorrect.",
        rate_limited: "Too many sign-in attempts. Please wait a few minutes and try again.",
        unavailable: "Sign-in is temporarily unavailable. Please try again shortly.",
      } as const;
      return { ok: false, error: messages[res.error] };
    }
    if (!res.user.profileComplete) return { ok: true, data: { redirectTo: withNext("/onboarding", next) } };
    return { ok: true, data: { redirectTo: safeNextPath(next) } };
  } catch (err) {
    return failure(err);
  }
}

export async function requestPasswordResetAction(raw: unknown): Promise<ActionResult<{ previewLink?: string }>> {
  const parsed = emailSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Enter a valid email address.", fieldErrors: { email: parsed.error.issues[0].message } };
  try {
    const res = await getAuthService().requestPasswordReset(parsed.data, `${await appOrigin()}/reset-password`);
    if (!res.ok) {
      return {
        ok: false,
        error:
          res.error === "rate_limited"
            ? "Too many emails have been requested. Please wait a few minutes and try again."
            : "We couldn't send the email right now. Please try again shortly.",
      };
    }
    return { ok: true, data: { previewLink: isPreviewMode() ? res.previewLink : undefined } };
  } catch (err) {
    return failure(err);
  }
}

export type ResetPasswordResult = ActionResult<Redirect> & { linkExpired?: boolean };

/**
 * The link is only used up when the form is submitted, so email scanners that
 * open links in advance can't spend it. Supabase accepts it once: the cookie
 * remembers that this browser has already used it, so a rejected password
 * (e.g. same as the old one) can be corrected without asking for a new email.
 */
export async function resetPasswordAction(raw: unknown, credentialRaw: unknown): Promise<ResetPasswordResult> {
  const parsed = newPasswordSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  const credential = recoveryCredentialSchema.safeParse(credentialRaw);
  const expired = { ok: false, linkExpired: true, error: "This password link has expired or has already been used." } as const;
  if (!credential.success) return expired;
  try {
    const auth = getAuthService();
    const jar = await cookies();
    const fingerprint = createHash("sha256").update(JSON.stringify(credential.data)).digest("hex");
    if (jar.get(RECOVERY_COOKIE)?.value !== fingerprint) {
      const started = await auth.startPasswordRecovery(credential.data);
      if (!started.ok) {
        if (started.error === "invalid_or_expired") return expired;
        return {
          ok: false,
          error:
            started.error === "rate_limited"
              ? "Too many attempts. Please wait a few minutes and try again."
              : "We couldn't check your link right now. Please try again shortly.",
        };
      }
      jar.set(RECOVERY_COOKIE, fingerprint, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/reset-password",
        maxAge: 600,
      });
    }
    const res = await auth.updatePassword(parsed.data.password);
    if (!res.ok) {
      if (res.error === "no_session") return expired;
      const messages = {
        same_password: "Your new password must be different from your current one.",
        weak_password: "That password is too easy to guess. Please choose a stronger one.",
        rate_limited: "Too many attempts. Please wait a few minutes and try again.",
        unavailable: "We couldn't save your new password right now. Please try again shortly.",
      } as const;
      return { ok: false, error: messages[res.error] };
    }
    jar.delete({ name: RECOVERY_COOKIE, path: "/reset-password" });
    return { ok: true, data: { redirectTo: "/sign-in?reset=1" } };
  } catch (err) {
    return failure(err);
  }
}

export async function signOutAction(): Promise<ActionResult<Redirect>> {
  try {
    await getAuthService().signOut();
    return { ok: true, data: { redirectTo: "/sign-in" } };
  } catch (err) {
    return failure(err);
  }
}

const CHECKIN_PATH = /^\/c\/([A-Za-z0-9_-]{43})(?:[?#].*)?$/;

export async function completeProfileAction(raw: unknown, next?: string): Promise<ActionResult<Redirect>> {
  const parsed = profileCompletionSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const user = await getSessionUser();
    if (!user || !user.emailVerified) return { ok: false, error: "Your session has ended. Please sign in again." };
    const v = parsed.data;
    const firstTimer = v.firstTimer === "yes";
    const repo = getRepository();
    const actor = toActor(user);
    await repo.completeProfile(actor, {
      firstName: v.firstName,
      lastName: v.lastName,
      phone: v.phone,
      dateOfBirth: v.dateOfBirth,
      gender: v.gender,
      firstTimer,
      firstTimerDetails: firstTimer
        ? {
            referralSource: v.referralSource!,
            referralSourceOther: v.referralSource === "other" ? (v.referralSourceOther ?? null) : null,
            preferredContactPeriod: v.preferredContactPeriod!,
          }
        : null,
    });

    // Guest arrived by scanning a service QR: record attendance for that same
    // service now (explicit POST, user intent is clear), then return them to it.
    const target = safeNextPath(next);
    const match = CHECKIN_PATH.exec(target);
    if (match && isWellFormedQrToken(match[1])) {
      await repo.checkIn(actor, hashQrToken(match[1]), new Date());
      return { ok: true, data: { redirectTo: `/c/${match[1]}?welcome=1` } };
    }
    return { ok: true, data: { redirectTo: target } };
  } catch (err) {
    return failure(err);
  }
}

export async function updateProfileAction(raw: unknown): Promise<ActionResult> {
  const parsed = profileUpdateSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error);
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Your session has ended. Please sign in again." };
    await getRepository().updateOwnProfile(toActor(user), parsed.data);
    return { ok: true, message: "Your details have been updated." };
  } catch (err) {
    return failure(err);
  }
}
