"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField, fieldA11y } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { Spinner } from "@/components/shared/spinner";
import type { RecoveryCredential } from "@/lib/data/repository";
import { newPasswordSchema } from "@/lib/validation/auth";
import { resetPasswordAction } from "./actions";

type Values = z.input<typeof newPasswordSchema>;

export function ResetPasswordForm({ credential }: { credential: RecoveryCredential }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<{ message: string; linkExpired?: boolean } | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onBlur",
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) => {
    setFailure(null);
    startTransition(async () => {
      try {
        const res = await resetPasswordAction(values, credential);
        if (res.ok) {
          router.replace(res.data!.redirectTo);
          return;
        }
        setFailure({ message: res.error, linkExpired: res.linkExpired });
      } catch {
        setFailure({ message: "We couldn't reach the server. Check your connection and try again." });
      }
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {failure && (
        <FormAlert>
          {failure.message}
          {failure.linkExpired && (
            <Link href="/forgot-password" className="mt-1 block font-semibold underline">
              Send me a new link
            </Link>
          )}
        </FormAlert>
      )}
      <FormField
        htmlFor="reset-password"
        label="New password"
        error={errors.password?.message}
        hint="At least 8 characters, with a letter and a number."
      >
        <PasswordInput {...fieldA11y("reset-password", errors.password?.message)} autoComplete="new-password" {...form.register("password")} />
      </FormField>
      <FormField htmlFor="reset-confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message}>
        <PasswordInput
          {...fieldA11y("reset-confirmPassword", errors.confirmPassword?.message)}
          autoComplete="new-password"
          {...form.register("confirmPassword")}
        />
      </FormField>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Spinner label="Saving" />}
        {pending ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
