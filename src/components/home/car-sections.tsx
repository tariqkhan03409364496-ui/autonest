import { logEmpty } from "@/lib/data/safe";
import { CarGrid } from "@/components/cars/car-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CarIcon } from "@/components/ui/icons";
import { Section, SectionHeader } from "@/components/ui/section";
import { getFeaturedCars, getLatestCars } from "@/lib/data/cars";

export async function FeaturedCars() {
  const cars = await getFeaturedCars(8).catch(logEmpty);
  // Hidden until at least one ad is featured, so the homepage never shows two empty boxes.
  if (cars.length === 0) return null;

  return (
    <Section tone="surface" aria-labelledby="featured-heading">
      <SectionHeader
        id="featured-heading"
        eyebrow="Featured"
        title="Featured cars"
        description="Hand-picked advertisements from sellers across Pakistan."
        action={{ label: "View all cars", href: "/cars?featured=1" }}
      />
      <CarGrid cars={cars} />
    </Section>
  );
}

export async function LatestCars() {
  const cars = await getLatestCars(8).catch(logEmpty);

  return (
    <Section aria-labelledby="latest-heading">
      <SectionHeader
        id="latest-heading"
        eyebrow="Just listed"
        title="Recently added cars"
        description="The newest approved advertisements, updated every few minutes."
        action={cars.length > 0 ? { label: "Browse all cars", href: "/cars" } : undefined}
      />
      {cars.length > 0 ? (
        <CarGrid cars={cars} />
      ) : (
        <EmptyState
          icon={<CarIcon width={24} height={24} />}
          title="No cars listed yet"
          description="AutoNest has just opened. Be one of the first sellers and reach buyers across Pakistan."
          action={<ButtonLink href="/sell">Sell your car</ButtonLink>}
        />
      )}
    </Section>
  );
}
