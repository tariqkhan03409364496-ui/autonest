"use client";

import { useActionState } from "react";
import { Field, FormAlert, inputClasses, invalidProps } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { requestPasswordReset } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/schema";

const initial: FormState = { status: "idle" };

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  const errors = state.fieldErrors ?? {};

  if (state.status === "success") {
    return (
      <FormAlert tone="success">
        If an account uses that email, we have sent it a link to choose a new password. The link works
        once and expires after one hour. Check your spam folder if you can&rsquo;t see it.
      </FormAlert>
    );
  }

  return (
    <form action={action} noValidate className="space-y-5">
      {state.status === "error" && state.message && <FormAlert>{state.message}</FormAlert>}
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
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
