import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free AutoNest account to buy or sell cars in Pakistan.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your free account"
      description="It takes less than a minute. No payment needed to sign up."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-accent-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton rows={4} />}>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
