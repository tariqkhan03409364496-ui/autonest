import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/container";
import { MailIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { siteConfig } from "@/config/site";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact and Support",
  description: "Get help with your account, an advertisement or a payment, or report a suspicious advertisement.",
};

const safetyTips = [
  "Never pay an advance or token amount before seeing the car in person.",
  "Meet in a busy public place and bring someone with you.",
  "Check the registration documents and match the chassis and engine numbers.",
  "Have the car inspected by a mechanic you trust.",
  "AutoNest staff will never ask for your password or a payment by phone.",
];

export default function ContactPage() {
  const c = siteConfig.contact;
  const details = [
    c.email && { label: "Email", value: c.email, href: `mailto:${c.email}` },
    c.phone && { label: "Phone", value: c.phone, href: `tel:${c.phone.replace(/\s/g, "")}` },
    c.whatsapp && { label: "WhatsApp", value: c.whatsapp, href: `https://wa.me/${c.whatsapp.replace(/\D/g, "")}` },
    c.address && { label: "Office", value: c.address },
    c.hours && { label: "Hours", value: c.hours },
  ].filter(Boolean) as { label: string; value: string; href?: string }[];

  return (
    <>
      <PageHeader
        title="Contact and support"
        description="Questions about an advertisement, a payment or your account? Send us a message. To report fraud, choose “Report fraud” as the topic."
        breadcrumb={[{ label: "Contact" }]}
      />
      <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
        <section aria-labelledby="form-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 id="form-heading" className="text-xl font-bold text-ink">
            Send us a message
          </h2>
          <p className="mt-1 text-sm text-muted">We reply by email. Fields marked optional can be left empty.</p>
          <div className="mt-6">
            <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-slate-100" />}>
              <ContactForm />
            </Suspense>
          </div>
        </section>

        <aside className="space-y-6">
          {details.length > 0 && (
            <section aria-labelledby="details-heading" className="rounded-2xl bg-navy-900 p-6 text-white">
              <h2 id="details-heading" className="flex items-center gap-2 font-bold">
                <MailIcon className="text-accent-400" /> Other ways to reach us
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                {details.map((d) => (
                  <div key={d.label}>
                    <dt className="text-slate-400">{d.label}</dt>
                    <dd className="font-medium">
                      {d.href ? (
                        <a href={d.href} className="hover:text-accent-400">
                          {d.value}
                        </a>
                      ) : (
                        d.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section aria-labelledby="safety-heading" className="rounded-2xl border border-accent-500/30 bg-accent-500/5 p-6">
            <h2 id="safety-heading" className="flex items-center gap-2 font-bold text-ink">
              <ShieldCheckIcon className="text-accent-600" /> Stay safe when buying
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
              {safetyTips.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-500" />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </Container>
    </>
  );
}
