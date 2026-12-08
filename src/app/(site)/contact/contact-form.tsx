"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { sendSupportMessage } from "./actions";
import { topics, type ContactFormState } from "./schema";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-ink placeholder:text-slate-400 transition-colors focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/30 aria-[invalid=true]:border-red-500";

function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

const initialState: ContactFormState = { status: "idle" };

export function ContactForm() {
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");
  const carParam = searchParams.get("ad") ?? "";
  const defaultTopic = topics.some((t) => t.value === topicParam) ? topicParam! : "general";

  const [state, formAction, pending] = useActionState(sendSupportMessage, initialState);
  const errors = state.fieldErrors ?? {};
  const invalid = (name: keyof typeof errors) =>
    errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <p className="text-lg font-semibold text-emerald-800">Thank you, your message has been sent.</p>
        <p className="mt-2 text-sm text-emerald-700">
          Our support team will reply to your email address as soon as possible.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.status === "error" && state.message && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {state.message}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" error={errors.name}>
          <input id="name" name="name" autoComplete="name" required className={`${input} h-12`} {...invalid("name")} />
        </Field>
        <Field label="Email address" name="email" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email" required className={`${input} h-12`} {...invalid("email")} />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone (optional)" name="phone" error={errors.phone}>
          <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="0300 1234567" className={`${input} h-12`} {...invalid("phone")} />
        </Field>
        <Field label="Topic" name="topic" error={errors.topic}>
          <Select id="topic" name="topic" defaultValue={defaultTopic}>
            {topics.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Subject" name="subject" error={errors.subject}>
        <input id="subject" name="subject" required maxLength={120} className={`${input} h-12`} {...invalid("subject")} />
      </Field>

      <Field
        label="Advertisement link (optional)"
        name="carRef"
        error={errors.carRef}
        hint="If you are reporting an advertisement, paste its link here."
      >
        <input id="carRef" name="carRef" maxLength={300} defaultValue={carParam.slice(0, 300)} className={`${input} h-12`} {...invalid("carRef")} />
      </Field>

      <Field label="Message" name="message" error={errors.message}>
        <textarea id="message" name="message" rows={6} required maxLength={3000} className={`${input} py-3`} {...invalid("message")} />
      </Field>

      {/* Spam trap: hidden from people, filled in by bots. */}
      {/* Spam trap: invisible to people. A name browsers never autofill. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <input name="hp_extra_7" tabIndex={-1} autoComplete="new-password" defaultValue="" />
      </div>

      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
