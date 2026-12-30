import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { isPreviewMode } from "@/lib/config";
import { AuthFormSkeleton } from "@/features/auth/auth-form-skeleton";
import { AuthHeading } from "@/features/auth/auth-heading";
import { SignInForm, type PreviewAccount } from "@/features/auth/sign-in-form";
import { FormAlert } from "@/components/shared/form-alert";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

const PREVIEW_ACCOUNTS: PreviewAccount[] = [
  { email: "member@preview.local", label: "Member", password: "Preview2026" },
  { email: "super@preview.local", label: "Super Administrator", password: "Preview2026" },
  { email: "attendance@preview.local", label: "Attendance Administrator", password: "Preview2026" },
  { email: "content@preview.local", label: "Content Administrator", password: "Preview2026" },
  { email: "leader@preview.local", label: "Leadership / Reporting", password: "Preview2026" },
  { email: "volunteer@preview.local", label: "Follow-up Volunteer", password: "Preview2026" },
];

type SectionProps = Pick<PageProps<"/sign-in">, "searchParams">;

// Not async: awaiting searchParams here would tie the shared prefetch to one URL.
export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <Link
        href="/"
        className="group -mt-6 mb-3 -ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-brand sm:-mt-8 sm:mb-5 lg:mt-0"
      >
        <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />
        Back to Home
      </Link>
      <AuthHeading
        title="Sign in"
        description="Welcome back. Use the email and password you registered with."
      />
      <Suspense fallback={<AuthFormSkeleton fields={2} />}>
        <SignInSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SignInSection({ searchParams }: SectionProps) {
  const sp = await searchParams;
  const rawNext = typeof sp.next === "string" ? sp.next : undefined;
  const next = rawNext ? safeNextPath(rawNext, "") || undefined : undefined;
  const fromCheckIn = next?.startsWith("/c/");

  return (
    <>
      {fromCheckIn && (
        <FormAlert tone="info" className="mb-5">
          Sign in to check in to this service. You&apos;ll come straight back to it.
        </FormAlert>
      )}
      {sp.reset === "1" && (
        <FormAlert tone="success" className="mb-5">
          Your password has been changed. Sign in with your new password.
        </FormAlert>
      )}
      <SignInForm next={next} previewAccounts={isPreviewMode() ? PREVIEW_ACCOUNTS : undefined} />
    </>
  );
}
