"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Field, FormAlert, inputClasses, invalidProps } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { login, resendConfirmation } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/schema";

const initial: FormState = { status: "idle" };

const notices: Record<string, { tone: "error" | "success" | "info"; text: string }> = {
  link: {
    tone: "info",
    text: "We couldn't finish logging you in from that link. If you just confirmed your email, please log in below. If the link was for a password reset, request a new one and open it in this browser.",
  },
};

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const notice = notices[params.get("error") ?? ""];

  const [state, action, pending] = useActionState(login, initial);
  const [resend, resendAction, resending] = useActionState(resendConfirmation, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <div className="space-y-5">
      {notice && state.status === "idle" && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}
      {next && state.status === "idle" && !notice && (
        <FormAlert tone="info">Please log in to continue.</FormAlert>
      )}
      {state.status === "error" && state.message && <FormAlert>{state.message}</FormAlert>}

      {state.unconfirmedEmail && (
        <form action={resendAction} className="rounded-xl border border-slate-200 p-4 text-sm">
          <input type="hidden" name="email" value={state.unconfirmedEmail} />
          {resend.status === "idle" ? (
            <p className="text-muted">
              Didn&rsquo;t get the email?{" "}
              <button type="submit" disabled={resending} className="font-semibold text-accent-600 hover:underline">
                {resending ? "Sending…" : "Send it again"}
              </button>
            </p>
          ) : (
            <p className={resend.status === "error" ? "text-red-600" : "text-emerald-700"}>{resend.message}</p>
          )}
        </form>
      )}

      <form action={action} noValidate className="space-y-5">
        <input type="hidden" name="next" value={next} />
        <Field label="Email address" name="email" error={errors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            className={inputClasses}
            {...invalidProps("email", errors.email)}
          />
        </Field>
        <Field
          label="Password"
          name="password"
          error={errors.password}
          action={
            <Link href="/forgot-password" className="text-sm font-semibold text-accent-600 hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            {...invalidProps("password", errors.password)}
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </div>
  );
}
