"use client";

import { startTransition, useActionState } from "react";
import { Field, FormAlert, inputClasses, invalidProps } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { City } from "@/lib/data/catalog";
import { updateProfile, type ProfileState } from "@/lib/profile/actions";
import { AvatarInput } from "./avatar-input";

const initial: ProfileState = { status: "idle" };

export function ProfileForm({
  userId,
  email,
  isSeller,
  cities,
  values,
}: {
  userId: string;
  email: string;
  isSeller: boolean;
  cities: City[];
  values: { fullName: string; cityId: string; bio: string; avatarUrl: string | null; phone: string; whatsapp: string };
}) {
  const [state, action, pending] = useActionState(updateProfile, initial);
  const e = state.fieldErrors ?? {};

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(ev) => {
        // Submit by hand so nothing typed is lost if the server finds a mistake.
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
    >
      {state.status === "error" && state.message && <FormAlert>{state.message}</FormAlert>}
      {state.status === "success" && <FormAlert tone="success">{state.message}</FormAlert>}

      <section className="space-y-5 rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-8">
        <h2 className="text-lg font-bold text-ink">Your details</h2>
        <AvatarInput userId={userId} currentUrl={values.avatarUrl} initial={(values.fullName || email).charAt(0).toUpperCase()} error={e.avatar} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name" name="fullName" error={e.fullName}>
            <input id="fullName" name="fullName" defaultValue={values.fullName} maxLength={80} autoComplete="name" className={inputClasses} {...invalidProps("fullName", e.fullName)} />
          </Field>
          <Field label="City" name="cityId" error={e.cityId}>
            <Select id="cityId" name="cityId" defaultValue={values.cityId}>
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Email address" name="email" hint="To change your email, please contact support.">
          <input id="email" value={email} readOnly disabled className={`${inputClasses} bg-slate-50 text-muted`} aria-describedby="email-hint" />
        </Field>
        <Field label="About you (optional)" name="bio" error={e.bio} hint={isSeller ? "Shown to buyers on your ads, e.g. your dealership or how long you have been selling." : "Up to 500 characters."}>
          <textarea id="bio" name="bio" rows={4} maxLength={500} defaultValue={values.bio} className={`${inputClasses} h-auto py-3`} {...invalidProps("bio", e.bio, true)} />
        </Field>
      </section>

      {isSeller && (
        <section className="space-y-5 rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-8">
          <div>
            <h2 className="text-lg font-bold text-ink">Contact numbers for your ads</h2>
            <p className="mt-1 text-sm text-muted">Kept private. Only buyers who unlock your ad can see them.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Mobile number" name="phone" error={e.phone}>
              <input id="phone" name="phone" type="tel" defaultValue={values.phone} placeholder="0300 1234567" className={inputClasses} {...invalidProps("phone", e.phone)} />
            </Field>
            <Field label="WhatsApp number (optional)" name="whatsapp" error={e.whatsapp}>
              <input id="whatsapp" name="whatsapp" type="tel" defaultValue={values.whatsapp} placeholder="0300 1234567" className={inputClasses} {...invalidProps("whatsapp", e.whatsapp)} />
            </Field>
          </div>
        </section>
      )}

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
