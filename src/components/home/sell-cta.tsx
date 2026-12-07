import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export function SellCta() {
  return (
    <section aria-labelledby="sell-cta-heading" className="bg-surface py-12 sm:py-16">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-accent-500 px-6 py-10 sm:px-12 sm:py-14">
          <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full bg-white/20 blur-2xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl text-navy-950">
              <h2 id="sell-cta-heading" className="text-2xl font-extrabold sm:text-3xl">
                Ready to sell your car?
              </h2>
              <p className="mt-2 text-base leading-relaxed text-navy-900/80">
                Post your advertisement with photos and full details. Buyers across Pakistan are looking.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/sell" variant="secondary" size="lg">
                Post an Ad
              </ButtonLink>
              <ButtonLink
                href="/packages"
                size="lg"
                variant="ghost"
                className="border border-navy-950/20 text-navy-950 hover:bg-navy-950/5"
              >
                See seller plans
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
