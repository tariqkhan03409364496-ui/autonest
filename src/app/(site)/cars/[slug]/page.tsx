import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { CarGrid } from "@/components/cars/car-card";
import { CompareButton } from "@/components/cars/compare-button";
import { FavouriteButton } from "@/components/cars/favourite-button";
import { Gallery } from "@/components/cars/gallery";
import { ViewTracker } from "@/components/cars/view-tracker";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  BadgeCheckIcon,
  CalendarIcon,
  ChatIcon,
  FlagIcon,
  FuelIcon,
  GaugeIcon,
  GearIcon,
  LockIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "@/components/ui/icons";
import { getSavedIds } from "@/lib/data/favourites";
import { getCarDetails, getSimilarCars, type CarDetails } from "@/lib/data/search";
import { carHref, formatMileage, formatPrice, formatPriceExact, fuelLabels, storageUrl, transmissionLabels } from "@/lib/format";

const UUID = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

function idFromSlug(slug: string) {
  return decodeURIComponent(slug).match(UUID)?.[1] ?? null;
}

export async function generateMetadata({ params }: PageProps<"/cars/[slug]">): Promise<Metadata> {
  const id = idFromSlug((await params).slug);
  const car = id ? await getCarDetails(id) : null;
  if (!car) return { title: "Car not found", robots: { index: false } };
  const description = `${car.title} for sale in ${car.city?.name ?? "Pakistan"}. ${formatPrice(car.price)}, ${formatMileage(car.mileageKm)}, ${fuelLabels[car.fuelType]}, ${transmissionLabels[car.transmission]}.`;
  return {
    title: `${car.title} for sale in ${car.city?.name ?? "Pakistan"}`,
    description,
    alternates: { canonical: carHref(car) },
    openGraph: {
      title: `${car.title} · ${formatPrice(car.price)}`,
      description,
      images: car.photos[0] ? [storageUrl("car-images", car.photos[0])] : undefined,
    },
  };
}

function Specs({ car }: { car: CarDetails }) {
  const rows: [string, string][] = [
    ["Make", car.brand?.name ?? "—"],
    ["Model", car.model?.name ?? "—"],
    ["Year", String(car.year)],
    ["Condition", car.condition === "new" ? "New" : "Used"],
    ["Mileage", formatMileage(car.mileageKm)],
    ["Fuel", fuelLabels[car.fuelType] ?? car.fuelType],
    ["Transmission", transmissionLabels[car.transmission] ?? car.transmission],
    ["Engine", car.engineCc ? `${car.engineCc.toLocaleString("en-PK")} cc` : "—"],
    ["Body type", car.category?.name ?? "—"],
    ["Assembly", car.assembly === "local" ? "Local" : "Imported"],
    ["Colour", car.color ?? "—"],
    ["Registered in", car.registeredCity ?? "—"],
    ["Located in", car.city?.name ?? "—"],
    ["Ad posted", car.publishedAt ? new Date(car.publishedAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" }) : "—"],
  ];
  return (
    <dl className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 py-3 sm:border-b sm:border-slate-100 sm:odd:pr-6 sm:even:pl-6">
          <dt className="text-sm text-muted">{k}</dt>
          <dd className="text-right text-sm font-semibold text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

async function SaveButton({ carId }: { carId: string }) {
  const saved = await getSavedIds();
  return <FavouriteButton carId={carId} saved={saved.has(carId)} variant="full" />;
}

async function Similar({ car }: { car: CarDetails }) {
  const cars = await getSimilarCars(car);
  if (cars.length === 0) return null;
  return (
    <section aria-labelledby="similar-title" className="mt-14">
      <h2 id="similar-title" className="mb-5 text-xl font-bold text-ink">
        Similar cars
      </h2>
      <CarGrid cars={cars} />
    </section>
  );
}

async function CarContent({ params }: { params: PageProps<"/cars/[slug]">["params"] }) {
  const { slug } = await params;
  const id = idFromSlug(slug);
  if (!id) notFound();
  const car = await getCarDetails(id);
  if (!car) notFound();

  // Old or shortened links go to the one official address of the ad.
  const canonical = carHref(car);
  if (`/cars/${decodeURIComponent(slug)}` !== canonical) permanentRedirect(canonical);

  const photos = car.photos.map((p) => storageUrl("car-images", p));
  const quick = [
    { icon: CalendarIcon, label: "Year", value: String(car.year) },
    { icon: GaugeIcon, label: "Mileage", value: formatMileage(car.mileageKm) },
    { icon: FuelIcon, label: "Fuel", value: fuelLabels[car.fuelType] ?? car.fuelType },
    { icon: GearIcon, label: "Transmission", value: transmissionLabels[car.transmission] ?? car.transmission },
  ];
  const contactHref = `/packages?car=${car.id}`;

  return (
    <>
      <ViewTracker carId={car.id} />
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-ink">Home</Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href="/cars" className="hover:text-ink">Buy cars</Link>
          </li>
          {car.brand && (
            <>
              <li aria-hidden>/</li>
              <li>
                <Link href={`/cars?brand=${car.brand.slug}`} className="hover:text-ink">{car.brand.name}</Link>
              </li>
            </>
          )}
          {car.brand && car.model && (
            <>
              <li aria-hidden>/</li>
              <li>
                <Link href={`/cars?brand=${car.brand.slug}&model=${car.model.slug}`} className="hover:text-ink">{car.model.name}</Link>
              </li>
            </>
          )}
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <Gallery photos={photos} alt={car.title} />

          {/* Title and price: shown here on phones, in the side panel on large screens. */}
          <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 lg:hidden">
            <TitleBlock car={car} />
          </div>

          <section className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {quick.map(({ icon: Icon, label, value }) => (
                <li key={label} className="flex flex-col items-center rounded-xl bg-surface px-2 py-4 text-center">
                  <Icon width={22} height={22} className="text-accent-600" />
                  <span className="mt-2 text-xs text-muted">{label}</span>
                  <span className="text-sm font-semibold text-ink">{value}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="specs-title" className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
            <h2 id="specs-title" className="text-lg font-bold text-ink">Car details</h2>
            <div className="mt-2">
              <Specs car={car} />
            </div>
          </section>

          {car.features.length > 0 && (
            <section aria-labelledby="features-title" className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
              <h2 id="features-title" className="text-lg font-bold text-ink">Features</h2>
              <ul className="mt-4 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
                {car.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-ink">
                    <span className="size-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="desc-title" className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-6">
            <h2 id="desc-title" className="text-lg font-bold text-ink">Seller&rsquo;s description</h2>
            <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ink">
              {car.description || "The seller has not added a description."}
            </p>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="hidden rounded-2xl bg-white p-6 ring-1 ring-slate-200 lg:block">
            <TitleBlock car={car} />
          </div>

          <div className="rounded-2xl bg-navy-900 p-6 text-white">
            <p className="flex items-center gap-2 font-semibold">
              <LockIcon width={20} height={20} className="text-accent-400" /> Contact the seller
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              To stop spam and fake buyers, the seller&rsquo;s number is shown after you get a contact package.
            </p>
            <div className="mt-5 grid gap-3">
              <ButtonLink href={contactHref} className="w-full">
                <PhoneIcon width={18} height={18} /> Show phone number
              </ButtonLink>
              <ButtonLink href={contactHref} variant="outline-light" className="w-full">
                <ChatIcon width={18} height={18} /> Send a message
              </ButtonLink>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 [&_button]:w-full">
              <Suspense fallback={<span className="h-11 animate-pulse rounded-xl bg-white/10" />}>
                <SaveButton carId={car.id} />
              </Suspense>
              <CompareButton carId={car.id} variant="full" />
            </div>
          </div>

          {car.seller && (
            <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
              <p className="text-sm text-muted">Seller</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-ink">
                {car.seller.fullName || "AutoNest seller"}
                {car.seller.isVerified && (
                  <Badge tone="green">
                    <BadgeCheckIcon width={14} height={14} /> Verified
                  </Badge>
                )}
              </p>
              <p className="mt-1 text-sm text-muted">
                Member since {new Date(car.seller.memberSince).toLocaleDateString("en-PK", { month: "long", year: "numeric" })}
              </p>
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <ShieldCheckIcon width={20} height={20} className="text-accent-600" /> Stay safe
            </p>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
              <li>Meet in a busy public place and inspect the car in daylight.</li>
              <li>Check the original documents and match the chassis and engine numbers.</li>
              <li>Never send an advance payment before seeing the car.</li>
            </ul>
            <Link
              href={`/contact?topic=fraud&ad=${encodeURIComponent(canonical)}`}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:underline"
            >
              <FlagIcon width={16} height={16} /> Report this ad
            </Link>
          </div>
        </aside>
      </div>

      <Suspense fallback={null}>
        <Similar car={car} />
      </Suspense>
    </>
  );
}

function TitleBlock({ car }: { car: CarDetails }) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {car.isFeatured && <Badge tone="accent">Featured</Badge>}
        {car.condition === "new" && <Badge tone="navy">New</Badge>}
      </div>
      <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight text-ink">{car.title}</h1>
      <p className="mt-3 text-3xl font-extrabold text-accent-600">{formatPrice(car.price)}</p>
      <p className="mt-1 text-sm text-muted">{formatPriceExact(car.price)}</p>
      {car.city && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
          <MapPinIcon width={16} height={16} /> {car.city.name}
        </p>
      )}
    </>
  );
}

export default function CarPage({ params }: PageProps<"/cars/[slug]">) {
  return (
    <div className="bg-surface">
      <Container className="py-6 sm:py-8">
        <Suspense
          fallback={
            <div className="grid gap-8 lg:grid-cols-[1fr_22rem]" aria-hidden>
              <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200" />
              <div className="h-80 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
            </div>
          }
        >
          <CarContent params={params} />
        </Suspense>
      </Container>
    </div>
  );
}
