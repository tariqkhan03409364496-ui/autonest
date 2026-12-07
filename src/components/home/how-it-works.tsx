import { Section, SectionHeader } from "@/components/ui/section";

const buyer = [
  { title: "Search for free", text: "Filter by brand, city, budget, year and more. Browsing is always free." },
  { title: "Choose a package", text: "Pick Basic, Standard or Premium to unlock seller contact details." },
  { title: "Contact the seller", text: "Call, WhatsApp or chat directly, and arrange an inspection." },
];

const seller = [
  { title: "Create an account", text: "Sign up as a seller and add your phone number." },
  { title: "Post your car", text: "Add photos, specifications and your price in a few minutes." },
  { title: "Get approved and sell", text: "Our team checks your ad, then serious buyers can reach you." },
];

function Steps({ title, steps }: { title: string; steps: typeof buyer }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
      <h3 className="text-xl font-bold">{title}</h3>
      <ol className="mt-6 space-y-6">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-500 font-bold text-navy-950">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{step.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function HowItWorks() {
  return (
    <Section tone="navy" aria-labelledby="how-heading">
      <SectionHeader
        id="how-heading"
        eyebrow="How it works"
        title="Simple for buyers and sellers"
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Steps title="Buying a car" steps={buyer} />
        <Steps title="Selling a car" steps={seller} />
      </div>
    </Section>
  );
}
