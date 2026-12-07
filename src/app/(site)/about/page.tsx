import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { BadgeCheckIcon, LockIcon, ShieldCheckIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "About Us",
  description: "AutoNest is an online marketplace for buying and selling new and used cars in Pakistan.",
};

const values = [
  {
    icon: ShieldCheckIcon,
    title: "Every ad is checked",
    text: "Our team reviews each advertisement before it is published, and again when important details change.",
  },
  {
    icon: BadgeCheckIcon,
    title: "Trust you can see",
    text: "Verified sellers carry a badge, and buyers can report any advertisement that looks wrong.",
  },
  {
    icon: LockIcon,
    title: "Privacy for sellers",
    text: "Phone numbers are never shown publicly. They are shared only with buyers who have unlocked them.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="About AutoNest"
        description="A safer, simpler way to buy and sell cars in Pakistan."
        breadcrumb={[{ label: "About us" }]}
      />

      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-4 text-base leading-relaxed text-slate-700">
            <h2 className="text-2xl font-bold text-ink">Why we built AutoNest</h2>
            <p>
              Buying or selling a car is one of the biggest purchases most families make. Too often it means
              wading through duplicate listings, out-of-date prices and calls from people who are not serious.
            </p>
            <p>
              AutoNest brings buyers and sellers from every city in Pakistan together in one place, with clear
              information, honest listings, and contact details that reach the right people.
            </p>
            <p>
              Browsing is always free. Buyers who are ready to talk to sellers choose a contact package, which
              keeps sellers&rsquo; phones free of time-wasters and helps us keep the platform running.
            </p>
          </div>

          <ul className="grid gap-4">
            {values.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-500/10 text-accent-600">
                  <Icon width={22} height={22} />
                </span>
                <div>
                  <h3 className="font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-14 flex flex-col items-start gap-4 rounded-2xl bg-navy-900 p-8 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">Have a question or an idea?</h2>
            <p className="mt-1 text-slate-300">We would love to hear from you.</p>
          </div>
          <ButtonLink href="/contact">Contact us</ButtonLink>
        </div>
      </Container>
    </>
  );
}
