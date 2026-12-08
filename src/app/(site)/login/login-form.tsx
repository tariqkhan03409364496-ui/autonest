"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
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

/** Seconds left until `retryAt`, ticking every second. */
function useCountdown(retryAt?: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!retryAt) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [retryAt]);
  return retryAt ? Math.max(0, Math.ceil((retryAt - now) / 1000)) : 0;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const notice = notices[params.get("error") ?? ""];

  const [state, action, pending] = useActionState(login, initial);
  const [resend, resendAction, resending] = useActionState(resendConfirmation, initial);
  const errors = state.fieldErrors ?? {};
  const secondsLeft = useCountdown(state.retryAt);
  const locked = secondsLeft > 0;

  return (
    <div className="space-y-5">
      {notice && state.status === "idle" && <FormAlert tone={notice.tone}>{notice.text}</FormAlert>}
      {next && state.status === "idle" && !notice && (
        <FormAlert tone="info">Please log in to continue.</FormAlert>
      )}
      {locked ? (
        <FormAlert>
          Too many login attempts. For your safety, logging in is paused.{" "}
          <span className="font-semibold tabular-nums" aria-live="polite">
            Try again in {mmss(secondsLeft)}
          </span>
          . Forgot your password?{" "}
          <Link href="/forgot-password" className="font-semibold underline">
            Reset it
          </Link>
        </FormAlert>
      ) : (
        state.status === "error" &&
        state.message &&
        !state.retryAt && <FormAlert>{state.message}</FormAlert>
      )}
      {state.retryAt && !locked && (
        <FormAlert tone="info">You can try logging in again now.</FormAlert>
      )}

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
            disabled={locked}
            placeholder={locked ? `Locked for ${mmss(secondsLeft)}` : undefined}
            {...invalidProps("password", errors.password)}
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending || locked} className="w-full">
          {locked ? `Try again in ${mmss(secondsLeft)}` : pending ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </div>
  );
}
