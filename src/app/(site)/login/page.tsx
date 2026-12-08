import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell, FormSkeleton } from "@/components/auth/auth-shell";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      description="Log in to manage your ads, saved cars and messages."
      footer={
        <>
          New to AutoNest?{" "}
          <Link href="/register" className="font-semibold text-accent-600 hover:underline">
            Create a free account
          </Link>
        </>
      }
    >
      <Suspense fallback={<FormSkeleton rows={2} />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
