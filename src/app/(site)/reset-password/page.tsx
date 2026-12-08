import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/forms/field";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

async function ResetContent() {
  // The link in the reset email logs the user in for a short time.
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-5">
        <FormAlert>This reset link has expired or was already used. Please request a new one.</FormAlert>
        <ButtonLink href="/forgot-password" size="lg" className="w-full">
          Request a new link
        </ButtonLink>
      </div>
    );
  }
  return (
    <>
      <p className="mb-5 text-sm text-muted">
        Account: <span className="font-semibold text-ink">{user.email}</span>
      </p>
      <ResetForm />
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password">
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <ResetContent />
      </Suspense>
    </AuthShell>
  );
}
