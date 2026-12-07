import { BrowseByBodyType, BrowseByBudget, PopularBrands } from "@/components/home/browse-sections";
import { FeaturedCars, LatestCars } from "@/components/home/car-sections";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ReviewsSection } from "@/components/home/reviews-section";
import { SellCta } from "@/components/home/sell-cta";
import { TrustStrip } from "@/components/home/trust-strip";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <FeaturedCars />
      <BrowseByBudget />
      <PopularBrands />
      <LatestCars />
      <BrowseByBodyType />
      <HowItWorks />
      <ReviewsSection />
      <SellCta />
    </>
  );
}
