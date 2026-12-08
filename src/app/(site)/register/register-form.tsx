"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Field, FormAlert, inputClasses, invalidProps } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { MailIcon, SearchIcon, TagIcon } from "@/components/ui/icons";
import { register } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/schema";

const initial: FormState = { status: "idle" };

const accountTypes = [
  { value: "buyer", label: "I want to buy", text: "Save cars, compare and contact sellers.", icon: SearchIcon },
  { value: "seller", label: "I want to sell", text: "Post ads for your cars. You can also buy.", icon: TagIcon },
] as const;

export function RegisterForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState(register, initial);
  const v = state.values;
  const defaultType = v?.accountType || (params.get("type") === "seller" ? "seller" : "buyer");
  const errors = state.fieldErrors ?? {};

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center sm:p-8">
        <MailIcon width={40} height={40} className="mx-auto text-emerald-600" />
        <p className="mt-4 text-lg font-semibold text-emerald-900">Check your email</p>
        <p className="mt-2 text-sm leading-relaxed text-emerald-800">
          We have sent a confirmation link to your inbox. Open it to activate your account, then you can
          log in. If you can&rsquo;t see it, check your spam folder.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-emerald-800">
          Already have an account with this email? Just{" "}
          <Link href="/login" className="font-semibold underline">log in</Link>, or use{" "}
          <Link href="/forgot-password" className="font-semibold underline">Forgot password</Link>.
        </p>
        <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-emerald-900 underline">
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-5">
      {state.status === "error" && state.message && <FormAlert>{state.message}</FormAlert>}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink">Account type</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {accountTypes.map(({ value, label, text, icon: Icon }) => (
            <label
              key={value}
              className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300 has-checked:border-accent-500 has-checked:bg-accent-500/5 has-checked:ring-1 has-checked:ring-accent-500 has-focus-visible:outline-2 has-focus-visible:outline-accent-500"
            >
              <input
                type="radio"
                name="accountType"
                value={value}
                defaultChecked={value === defaultType}
                className="sr-only"
              />
              <Icon width={22} height={22} className="mt-0.5 shrink-0 text-accent-600" />
              <span>
                <span className="block text-sm font-semibold text-ink">{label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">{text}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.accountType && <p className="mt-1.5 text-sm text-red-600">{errors.accountType}</p>}
      </fieldset>

      <Field label="Full name" name="fullName" error={errors.fullName}>
        <input
          id="fullName"
          name="fullName"
          autoComplete="name"
          required
          defaultValue={v?.fullName}
          maxLength={80}
          className={inputClasses}
          {...invalidProps("fullName", errors.fullName)}
        />
      </Field>

      <Field label="Email address" name="email" error={errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={v?.email}
          className={inputClasses}
          {...invalidProps("email", errors.email)}
        />
      </Field>

      <Field
        label="Password"
        name="password"
        error={errors.password}
        hint="At least 8 characters, with a letter and a number."
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          {...invalidProps("password", errors.password, true)}
        />
      </Field>

      <div>
        <label className="flex items-start gap-3 text-sm text-muted">
          <input
            type="checkbox"
            name="terms"
            required
            defaultChecked={v?.terms === "on"}
            className="mt-0.5 size-4 shrink-0 rounded border-slate-300 accent-accent-500"
            {...invalidProps("terms", errors.terms)}
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-ink underline-offset-2 hover:underline">
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-ink underline-offset-2 hover:underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {errors.terms && (
          <p id="terms-error" className="mt-1.5 text-sm text-red-600">
            {errors.terms}
          </p>
        )}
      </div>

      {/* Spam trap: hidden from people, filled in by bots. */}
      {/* Spam trap: invisible to people. A name browsers never autofill. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <input name="hp_extra_7" tabIndex={-1} autoComplete="new-password" defaultValue="" />
      </div>

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
