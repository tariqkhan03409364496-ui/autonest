import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FormAlert } from "@/components/forms/field";
import { PageHeader } from "@/components/layout/page-header";
import { SellForm } from "@/components/sell/sell-form";
import { Container } from "@/components/ui/container";
import { getCurrentUser } from "@/lib/auth/session";
import { getBrands, getCategories, getCities, getModels } from "@/lib/data/catalog";
import { formatPkMobile } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit ad", robots: { index: false } };

type Row = {
  id: string;
  status: string;
  rejection_reason: string | null;
  brand_id: number;
  model_id: number;
  category_id: number | null;
  city_id: number;
  title: string;
  condition: string;
  year: number;
  price: number;
  mileage_km: number;
  fuel_type: string;
  transmission: string;
  engine_cc: number | null;
  color: string | null;
  assembly: string;
  registered_city: string | null;
  description: string;
  features: string[];
  images: { storage_path: string; position: number }[];
};

async function Edit({ params }: { params: PageProps<"/dashboard/listings/[id]/edit">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/listings/${id}/edit`);

  const supabase = await createClient();
  const [{ data: car }, brands, models, cities, categories, { data: contact }] = await Promise.all([
    supabase
      .from("cars")
      .select(
        "id, status, rejection_reason, brand_id, model_id, category_id, city_id, title, condition, year, price, mileage_km, fuel_type, transmission, engine_cc, color, assembly, registered_city, description, features, images:car_images(storage_path, position)",
      )
      .eq("id", id)
      .eq("seller_id", user.id)
      .maybeSingle<Row>(),
    getBrands(),
    getModels(),
    getCities(),
    getCategories(),
    supabase.from("seller_contacts").select("phone, whatsapp").eq("seller_id", user.id).maybeSingle(),
  ]);
  if (!car) notFound();
  if (car.status === "sold") {
    return <FormAlert tone="info">This car is marked as sold, so the ad can no longer be edited.</FormAlert>;
  }

  return (
    <div className="space-y-6">
      {car.status === "rejected" && car.rejection_reason && (
        <FormAlert>
          <span className="font-semibold">Our team asked for changes: </span>
          {car.rejection_reason} Fix it below and save to send the ad for review again.
        </FormAlert>
      )}
      <SellForm
        userId={user.id}
        carId={car.id}
        brands={brands}
        models={models}
        cities={cities}
        categories={categories}
        phone={contact?.phone ? formatPkMobile(contact.phone) : ""}
        whatsapp={contact?.whatsapp ? formatPkMobile(contact.whatsapp) : ""}
        initial={{
          brandId: String(car.brand_id),
          modelId: String(car.model_id),
          categoryId: car.category_id ? String(car.category_id) : "",
          year: String(car.year),
          condition: car.condition,
          fuelType: car.fuel_type,
          transmission: car.transmission,
          assembly: car.assembly,
          mileageKm: String(car.mileage_km),
          engineCc: car.engine_cc ? String(car.engine_cc) : "",
          color: car.color ?? "",
          registeredCity: car.registered_city ?? "",
          price: String(car.price),
          cityId: String(car.city_id),
          title: car.title,
          description: car.description,
          features: car.features,
          photos: [...car.images].sort((a, b) => a.position - b.position).map((i) => i.storage_path),
        }}
      />
    </div>
  );
}

export default function EditAdPage({ params }: PageProps<"/dashboard/listings/[id]/edit">) {
  return (
    <>
      <PageHeader
        title="Edit ad"
        breadcrumb={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "My ads", href: "/dashboard/listings" },
          { label: "Edit" },
        ]}
      />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <div className="mx-auto max-w-4xl">
            <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" aria-hidden />}>
              <Edit params={params} />
            </Suspense>
          </div>
        </Container>
      </div>
    </>
  );
}
