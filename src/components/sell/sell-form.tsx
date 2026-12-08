"use client";

import { useActionState, useEffect, useMemo, useRef, useState, startTransition } from "react";
import { Field, FormAlert, inputClasses, invalidProps } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  assemblyOptions,
  conditionOptions,
  featureOptions,
  fuelOptions,
  transmissionOptions,
  yearOptions,
} from "@/config/car-options";
import { createAd, updateAd } from "@/lib/ads/actions";
import type { AdFormState } from "@/lib/ads/schema";
import type { Brand, Category, City, Model } from "@/lib/data/catalog";
import { formatPrice } from "@/lib/format";
import { PhotoUploader } from "./photo-uploader";

const initial: AdFormState = { status: "idle" };

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-8">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function RadioPills({
  name,
  options,
  value,
  onChange,
  error,
  label,
}: {
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-slate-300 has-checked:border-accent-500 has-checked:bg-accent-500/10 has-focus-visible:outline-2 has-focus-visible:outline-accent-500"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </fieldset>
  );
}

export type AdInitial = {
  brandId: string;
  modelId: string;
  categoryId: string;
  year: string;
  condition: string;
  fuelType: string;
  transmission: string;
  assembly: string;
  mileageKm: string;
  engineCc: string;
  color: string;
  registeredCity: string;
  price: string;
  cityId: string;
  title: string;
  description: string;
  features: string[];
  photos: string[];
};

export function SellForm({
  userId,
  carId,
  brands,
  models,
  cities,
  categories,
  phone,
  whatsapp,
  initial: ad,
}: {
  userId: string;
  carId: string;
  brands: Brand[];
  models: Model[];
  cities: City[];
  categories: Category[];
  phone: string;
  whatsapp: string;
  /** Existing ad details when editing. */
  initial?: AdInitial;
}) {
  const editing = !!ad;
  const [state, formAction, pending] = useActionState(editing ? updateAd : createAd, initial);
  const errors = state.fieldErrors ?? {};
  const alertRef = useRef<HTMLDivElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [brandId, setBrandId] = useState(ad?.brandId ?? "");
  const [modelId, setModelId] = useState(ad?.modelId ?? "");
  const [categoryId, setCategoryId] = useState(ad?.categoryId ?? "");
  const [year, setYear] = useState(ad?.year ?? "");
  const [condition, setCondition] = useState(ad?.condition ?? "used");
  const [fuel, setFuel] = useState(ad?.fuelType ?? "petrol");
  const [transmission, setTransmission] = useState(ad?.transmission ?? "manual");
  const [assembly, setAssembly] = useState(ad?.assembly ?? "local");
  const [price, setPrice] = useState(ad?.price ?? "");
  const [title, setTitle] = useState(ad?.title ?? "");
  const [titleEdited, setTitleEdited] = useState(editing);

  const brandModels = useMemo(() => models.filter((m) => String(m.brand_id) === brandId), [models, brandId]);
  const brand = brands.find((b) => String(b.id) === brandId);
  const model = models.find((m) => String(m.id) === modelId);
  const suggestedTitle = [brand?.name, model?.name, year].filter(Boolean).join(" ");
  const shownTitle = titleEdited ? title : suggestedTitle;
  const priceNumber = Number(price.replace(/[^\d]/g, ""));

  useEffect(() => {
    if (state.status === "error") alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    // Submitting by hand keeps everything the seller typed if the server finds a mistake.
    e.preventDefault();
    const form = e.currentTarget;
    if (form.querySelector('input[name="photosUploading"]')) {
      setLocalError("Please wait until all photos have finished uploading.");
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setLocalError(null);
    const data = new FormData(form);
    startTransition(() => formAction(data));
  }

  const alert = localError ?? (state.status === "error" ? state.message : null);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <input type="hidden" name="carId" value={carId} />
      <div ref={alertRef}>{alert && <FormAlert>{alert}</FormAlert>}</div>

      <Section title="1. Your car" description="Choose the make and model first.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Make (brand)" name="brandId" error={errors.brandId}>
            <Select
              id="brandId"
              name="brandId"
              value={brandId}
              onChange={(e) => {
                setBrandId(e.target.value);
                setModelId("");
              }}
              {...invalidProps("brandId", errors.brandId)}
            >
              <option value="">Select make</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Model" name="modelId" error={errors.modelId}>
            <Select
              id="modelId"
              name="modelId"
              value={modelId}
              disabled={!brandId}
              onChange={(e) => {
                setModelId(e.target.value);
                const m = models.find((x) => String(x.id) === e.target.value);
                if (m?.category_id) setCategoryId(String(m.category_id));
              }}
              {...invalidProps("modelId", errors.modelId)}
            >
              <option value="">{brandId ? "Select model" : "Select make first"}</option>
              {brandModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Year" name="year" error={errors.year}>
            <Select id="year" name="year" value={year} onChange={(e) => setYear(e.target.value)} {...invalidProps("year", errors.year)}>
              <option value="">Select year</option>
              {yearOptions().map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Body type" name="categoryId" error={errors.categoryId}>
            <Select id="categoryId" name="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Select body type</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <RadioPills name="condition" label="Condition" options={conditionOptions} value={condition} onChange={setCondition} error={errors.condition} />
          <RadioPills name="assembly" label="Assembly" options={assemblyOptions} value={assembly} onChange={setAssembly} error={errors.assembly} />
          <RadioPills name="fuelType" label="Fuel" options={fuelOptions} value={fuel} onChange={setFuel} error={errors.fuelType} />
          <RadioPills name="transmission" label="Transmission" options={transmissionOptions} value={transmission} onChange={setTransmission} error={errors.transmission} />
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {condition === "used" ? (
            <Field label="Mileage (km)" name="mileageKm" error={errors.mileageKm}>
              <input id="mileageKm" name="mileageKm" inputMode="numeric" defaultValue={ad?.mileageKm} placeholder="e.g. 45000" className={inputClasses} {...invalidProps("mileageKm", errors.mileageKm)} />
            </Field>
          ) : (
            <input type="hidden" name="mileageKm" value="0" />
          )}
          <Field label="Engine capacity (cc)" name="engineCc" error={errors.engineCc} hint="Optional">
            <input id="engineCc" name="engineCc" inputMode="numeric" defaultValue={ad?.engineCc} placeholder="e.g. 1300" className={inputClasses} {...invalidProps("engineCc", errors.engineCc, true)} />
          </Field>
          <Field label="Colour" name="color" error={errors.color} hint="Optional">
            <input id="color" name="color" maxLength={40} defaultValue={ad?.color} placeholder="e.g. White" className={inputClasses} {...invalidProps("color", errors.color, true)} />
          </Field>
          <Field label="Registered in" name="registeredCity" error={errors.registeredCity} hint="Optional. Write Un-registered if it is not registered yet.">
            <input id="registeredCity" name="registeredCity" maxLength={60} defaultValue={ad?.registeredCity} placeholder="e.g. Lahore" className={inputClasses} {...invalidProps("registeredCity", errors.registeredCity, true)} />
          </Field>
        </div>
      </Section>

      <Section title="2. Price and location">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Price (PKR)"
            name="price"
            error={errors.price}
            hint={priceNumber >= 10_000 ? `= ${formatPrice(priceNumber)}` : "Enter the full amount, e.g. 4500000"}
          >
            <input
              id="price"
              name="price"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^\d,]/g, ""))}
              placeholder="e.g. 4500000"
              className={inputClasses}
              {...invalidProps("price", errors.price, true)}
            />
          </Field>
          <Field label="City where the car is" name="cityId" error={errors.cityId}>
            <Select id="cityId" name="cityId" defaultValue={ad?.cityId ?? ""} {...invalidProps("cityId", errors.cityId)}>
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Section>

      <Section title="3. Photos" description="Ads with good photos sell much faster. The first photo is shown in search results.">
        <PhotoUploader userId={userId} carId={carId} error={errors.photos} initialPaths={ad?.photos} />
      </Section>

      <Section title="4. Title and description">
        <div className="space-y-5">
          <Field label="Ad title" name="title" error={errors.title} hint="We fill this in from the make, model and year. You can change it.">
            <input
              id="title"
              name="title"
              maxLength={120}
              value={shownTitle}
              onChange={(e) => {
                setTitleEdited(true);
                setTitle(e.target.value);
              }}
              placeholder="e.g. Toyota Corolla GLi 2019, first owner"
              className={inputClasses}
              {...invalidProps("title", errors.title, true)}
            />
          </Field>
          <Field label="Description" name="description" error={errors.description} hint="Condition, service history, any accidents or repairs, reason for selling.">
            <textarea
              id="description"
              name="description"
              rows={6}
              maxLength={5000}
              defaultValue={ad?.description}
              className={`${inputClasses} h-auto py-3`}
              {...invalidProps("description", errors.description, true)}
            />
          </Field>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink">Features (optional)</legend>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
              {featureOptions.map((f) => (
                <label key={f} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-slate-50">
                  <input type="checkbox" name="features" value={f} defaultChecked={ad?.features.includes(f)} className="size-4 shrink-0 accent-accent-500" />
                  {f}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </Section>

      <Section
        title="5. Your phone number"
        description="Your number stays private. Buyers only see it after buying a contact package, which protects you from spam calls."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Mobile number" name="phone" error={errors.phone}>
            <input id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={phone} placeholder="0300 1234567" className={inputClasses} {...invalidProps("phone", errors.phone)} />
          </Field>
          <Field label="WhatsApp number" name="whatsapp" error={errors.whatsapp} hint="Optional. Leave empty if it is the same as above or you don't use WhatsApp.">
            <input id="whatsapp" name="whatsapp" type="tel" defaultValue={whatsapp} placeholder="0300 1234567" className={inputClasses} {...invalidProps("whatsapp", errors.whatsapp, true)} />
          </Field>
        </div>
      </Section>

      <div className="flex flex-col gap-4 rounded-2xl bg-navy-900 p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <p className="text-sm leading-relaxed text-slate-300">
          {editing
            ? "Changing the price only updates your ad straight away. Other changes (details, photos, description) are checked by our team again before they go live."
            : "Our team checks every ad before it goes live, usually within a few hours. By posting you confirm the details are true and the car is yours to sell."}
        </p>
        <Button type="submit" size="lg" disabled={pending} className="shrink-0">
          {pending ? "Saving…" : editing ? "Save changes" : "Submit for review"}
        </Button>
      </div>
    </form>
  );
}
