import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex flex-1 items-center bg-surface">
        <Container className="py-20 text-center">
          <p className="font-display text-6xl font-extrabold text-accent-500">404</p>
          <h1 className="mt-4 text-2xl font-bold text-ink sm:text-3xl">We couldn&rsquo;t find that page</h1>
          <p className="mx-auto mt-3 max-w-md text-muted">
            The page may have moved, or the advertisement may have been sold or removed.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/">Go to homepage</ButtonLink>
            <ButtonLink href="/cars" variant="outline">
              Browse cars
            </ButtonLink>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
