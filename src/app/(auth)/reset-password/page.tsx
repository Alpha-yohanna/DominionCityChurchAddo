import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AuthFormSkeleton } from "@/features/auth/auth-form-skeleton";
import { AuthHeading } from "@/features/auth/auth-heading";
import { BackToSignIn } from "@/features/auth/forgot-password-form";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { recoveryCredentialSchema } from "@/lib/validation/auth";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

type Props = Pick<PageProps<"/reset-password">, "searchParams">;

// Not async: awaiting searchParams here would tie the shared prefetch to one URL.
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={2} />}>
      <ResetSection searchParams={searchParams} />
    </Suspense>
  );
}

/**
 * Opened from the recovery email with ?token_hash= (supabase/templates/recovery.html)
 * or ?code= (Supabase's default template). Supabase sends ?error= for a spent link.
 */
async function ResetSection({ searchParams }: Props) {
  const sp = await searchParams;
  const credential = recoveryCredentialSchema.safeParse(sp.token_hash ? { tokenHash: sp.token_hash } : { code: sp.code });

  if (sp.error || !credential.success) {
    return (
      <>
        <AuthHeading
          title="This link can't be used"
          description="It has expired, has already been used, or is incomplete. Ask for a new one and open it as soon as it arrives."
        />
        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">Send me a new link</Link>
        </Button>
        <BackToSignIn />
      </>
    );
  }

  return (
    <>
      <AuthHeading
        title="Choose a new password"
        description="You'll be signed out on all your devices, then you can sign in with the new password."
      />
      <ResetPasswordForm credential={credential.data} />
      <BackToSignIn />
    </>
  );
}
