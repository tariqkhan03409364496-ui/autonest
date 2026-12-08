import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CarGrid, CarGridSkeleton } from "@/components/cars/car-card";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { HeartIcon } from "@/components/ui/icons";
import { getCurrentUser } from "@/lib/auth/session";
import { getCarsByIds } from "@/lib/data/search";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saved cars", robots: { index: false } };

async function SavedCars() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/saved");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favourites")
    .select("car_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) console.error("saved cars failed:", error.message);
  const ids = (data ?? []).map((r) => r.car_id);
  // Only cars that are still for sale are shown.
  const cars = await getCarsByIds(ids);

  if (cars.length === 0) {
    return (
      <EmptyState
        icon={<HeartIcon width={24} height={24} />}
        title="No saved cars yet"
        description="Tap the heart on any car to save it here, so you can find it again easily."
        action={<ButtonLink href="/cars">Browse cars</ButtonLink>}
      />
    );
  }
  return <CarGrid cars={cars} savedIds={new Set(ids)} />;
}

export default function SavedPage() {
  return (
    <>
      <PageHeader title="Saved cars" breadcrumb={[{ label: "Dashboard", href: "/dashboard" }, { label: "Saved cars" }]} />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <Suspense fallback={<CarGridSkeleton count={4} />}>
            <SavedCars />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
