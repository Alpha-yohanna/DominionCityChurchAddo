import type { Metadata } from "next";
import { AuthHeading } from "@/features/auth/auth-heading";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Forgot your password?"
        description="Enter the email address you registered with and we'll send you a link to choose a new one."
      />
      <ForgotPasswordForm />
    </>
  );
}
