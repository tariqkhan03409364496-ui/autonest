import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { SellForm } from "@/components/sell/sell-form";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { CameraIcon, LockIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { becomeSeller } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { getBrands, getCategories, getCities, getModels } from "@/lib/data/catalog";
import { formatPkMobile } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Sell Your Car",
  description: "Post your car for sale in Pakistan with photos and your price. Every ad is reviewed before it goes live.",
};

const steps = [
  { icon: CameraIcon, title: "Add details and photos", text: "Takes about 5 minutes from your phone or computer." },
  { icon: ShieldCheckIcon, title: "We review your ad", text: "Our team checks every ad, usually within a few hours." },
  { icon: LockIcon, title: "Serious buyers contact you", text: "Your number is only shown to buyers who paid for a contact package." },
];

function Intro({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl">
      <ol className="grid gap-4 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
            <span className="flex items-center gap-2 text-sm font-semibold text-accent-600">
              <Icon width={20} height={20} /> Step {i + 1}
            </span>
            <p className="mt-3 font-semibold text-ink">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 rounded-2xl bg-white p-6 text-center ring-1 ring-slate-200 sm:p-10">{children}</div>
    </div>
  );
}

async function SellContent() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Intro>
        <p className="text-lg font-semibold text-ink">Create a free seller account to post your ad</p>
        <p className="mt-2 text-sm text-muted">Posting an ad is free.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/register?type=seller" size="lg">
            Create seller account
          </ButtonLink>
          <ButtonLink href="/login?next=/sell" size="lg" variant="outline">
            I already have an account
          </ButtonLink>
        </div>
      </Intro>
    );
  }

  if (user.isBanned) {
    return (
      <Intro>
        <p className="text-lg font-semibold text-ink">This account cannot post ads</p>
        <p className="mt-2 text-sm text-muted">It has been suspended. Please contact support if you think this is a mistake.</p>
        <ButtonLink href="/contact" className="mt-6">
          Contact support
        </ButtonLink>
      </Intro>
    );
  }

  if (user.role === "buyer") {
    return (
      <Intro>
        <p className="text-lg font-semibold text-ink">Your account is a buyer account</p>
        <p className="mt-2 text-sm text-muted">Switch it to a seller account to post ads. You can still buy cars.</p>
        <form action={becomeSeller} className="mt-6">
          <input type="hidden" name="next" value="/sell" />
          <Button type="submit" size="lg">
            Switch to seller account
          </Button>
        </form>
      </Intro>
    );
  }

  const supabase = await createClient();
  const [brands, models, cities, categories, contact] = await Promise.all([
    getBrands(),
    getModels(),
    getCities(),
    getCategories(),
    supabase.from("seller_contacts").select("phone, whatsapp").eq("seller_id", user.id).maybeSingle(),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <SellForm
        userId={user.id}
        carId={crypto.randomUUID()}
        brands={brands}
        models={models}
        cities={cities}
        categories={categories}
        phone={contact.data?.phone ? formatPkMobile(contact.data.phone) : ""}
        whatsapp={contact.data?.whatsapp ? formatPkMobile(contact.data.whatsapp) : ""}
      />
    </div>
  );
}

function SellSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-64 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
      ))}
    </div>
  );
}

export default function SellPage() {
  return (
    <>
      <PageHeader
        title="Sell your car"
        description="Reach serious buyers across Pakistan. Posting is free and every ad is checked by our team."
        breadcrumb={[{ label: "Sell your car" }]}
      />
      <div className="bg-surface">
        <Container className="py-10 sm:py-12">
          <Suspense fallback={<SellSkeleton />}>
            <SellContent />
          </Suspense>
        </Container>
      </div>
    </>
  );
}
