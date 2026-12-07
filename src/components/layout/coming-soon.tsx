import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PageHeader } from "./page-header";

/** Temporary page for sections that are built in a later stage. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} breadcrumb={[{ label: title }]} />
      <Container className="py-16 sm:py-24">
        <div className="mx-auto max-w-xl text-center">
          <p className="inline-flex rounded-full bg-accent-500/10 px-3 py-1 text-sm font-semibold text-accent-600">
            Opening soon
          </p>
          <p className="mt-4 text-lg leading-relaxed text-muted">{description}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/">Back to home</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Contact us
            </ButtonLink>
          </div>
        </div>
      </Container>
    </>
  );
}
