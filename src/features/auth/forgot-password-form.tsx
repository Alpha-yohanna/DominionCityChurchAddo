"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, MailCheck } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField, fieldA11y } from "@/components/shared/form-field";
import { Spinner } from "@/components/shared/spinner";
import { emailSchema } from "@/lib/validation/auth";
import { requestPasswordResetAction } from "./actions";

const schema = z.object({ email: emailSchema });
type Values = z.input<typeof schema>;

export function BackToSignIn() {
  return (
    <Link href="/sign-in" className="mt-8 inline-flex items-center gap-1.5 py-1 text-sm font-semibold text-brand hover:underline">
      <ArrowLeft className="size-4" aria-hidden /> Back to sign in
    </Link>
  );
}

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ email: string; previewLink?: string } | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(({ email }) => {
    setFormError(null);
    startTransition(async () => {
      try {
        const res = await requestPasswordResetAction(email);
        if (res.ok) setSent({ email: email.trim().toLowerCase(), previewLink: res.data?.previewLink });
        else setFormError(res.error);
      } catch {
        setFormError("We couldn't reach the server. Check your connection and try again.");
      }
    });
  });

  if (sent) {
    return (
      <div>
        <div role="status" className="border-l-4 border-brand bg-brand-50 px-5 py-5">
          <p className="flex items-center gap-2.5 font-heading text-lg font-bold text-brand-navy">
            <MailCheck className="size-5 text-brand" aria-hidden /> Check your email
          </p>
          <p className="mt-2 text-sm leading-relaxed">
            If <strong className="font-semibold break-all text-brand-navy">{sent.email}</strong> has an account, a password link is
            on its way. It works once and expires shortly.
          </p>
          <p className="mt-2 text-sm leading-relaxed">Nothing after a few minutes? Check your spam folder before asking for another.</p>
        </div>
        {sent.previewLink && (
          <FormAlert tone="info" className="mt-4">
            <strong>Preview mode:</strong> no email is sent.{" "}
            <a href={sent.previewLink} className="font-semibold text-brand underline">
              Open the password link
            </a>
          </FormAlert>
        )}
        <Button type="button" variant="outline" size="lg" className="mt-6 w-full" onClick={() => setSent(null)}>
          Use a different email or resend
        </Button>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && <FormAlert>{formError}</FormAlert>}
        <FormField htmlFor="forgot-email" label="Email address" error={errors.email?.message}>
          <Input
            {...fieldA11y("forgot-email", errors.email?.message)}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            {...form.register("email")}
          />
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending && <Spinner label="Sending" />}
          {pending ? "Sending…" : "Email me a link"}
        </Button>
      </form>
      <BackToSignIn />
    </>
  );
}
