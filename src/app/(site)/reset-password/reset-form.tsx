"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Field, FormAlert, invalidProps } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { updatePassword } from "@/lib/auth/actions";
import type { FormState } from "@/lib/auth/schema";

const initial: FormState = { status: "idle" };

export function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="space-y-5">
      {state.status === "error" && state.message && <FormAlert>{state.message}</FormAlert>}
      <Field label="New password" name="password" error={errors.password} hint="At least 8 characters, with a letter and a number.">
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
      <Field label="Type it again" name="confirm" error={errors.confirm}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required {...invalidProps("confirm", errors.confirm)} />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
