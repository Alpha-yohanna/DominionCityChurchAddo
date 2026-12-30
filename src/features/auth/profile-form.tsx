"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, fieldA11y } from "@/components/shared/form-field";
import { Spinner } from "@/components/shared/spinner";
import { profileUpdateSchema } from "@/lib/validation/auth";
import { updateProfileAction } from "./actions";

type Values = z.input<typeof profileUpdateSchema>;

export function ProfileForm({ defaults }: { defaults: Values }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<Values>({ resolver: zodResolver(profileUpdateSchema), defaultValues: defaults });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    startTransition(async () => {
      try {
        const res = await updateProfileAction(values);
        if (res.ok) {
          toast.success(res.message ?? "Saved");
          form.reset(values);
        } else {
          toast.error(res.error);
          for (const [k, m] of Object.entries(res.fieldErrors ?? {})) form.setError(k as keyof Values, { message: m });
        }
      } catch {
        toast.error("We couldn't reach the server. Check your connection and try again.");
      }
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField htmlFor="profile-firstName" label="First name" error={errors.firstName?.message}>
          <Input {...fieldA11y("profile-firstName", errors.firstName?.message)} autoComplete="given-name" {...form.register("firstName")} />
        </FormField>
        <FormField htmlFor="profile-lastName" label="Last name" error={errors.lastName?.message}>
          <Input {...fieldA11y("profile-lastName", errors.lastName?.message)} autoComplete="family-name" {...form.register("lastName")} />
        </FormField>
      </div>
      <FormField htmlFor="profile-phone" label="Phone number" error={errors.phone?.message}>
        <Input {...fieldA11y("profile-phone", errors.phone?.message)} type="tel" inputMode="tel" autoComplete="tel" {...form.register("phone")} />
      </FormField>
      <div className="flex justify-end">
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending || !isDirty}>
          {pending && <Spinner label="Saving" />}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
