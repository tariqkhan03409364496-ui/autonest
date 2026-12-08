import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { HeaderNav } from "./header-nav";
import { Logo } from "./logo";
import { SiteNav } from "./site-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900 text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-accent-500 focus:px-4 focus:py-2 focus:text-navy-950"
      >
        Skip to content
      </a>
      <Container className="relative flex h-16 items-center justify-between gap-6">
        <Logo />
        <Suspense fallback={<SiteNav account={{ state: "loading" }} />}>
          <HeaderNav />
        </Suspense>
      </Container>
    </header>
  );
}
