import { Container } from "@/components/ui/container";
import { BadgeCheckIcon, ChatIcon, LockIcon, ShieldCheckIcon } from "@/components/ui/icons";

const items = [
  { icon: ShieldCheckIcon, title: "Admin-approved ads", text: "Checked before they go live" },
  { icon: BadgeCheckIcon, title: "Verified sellers", text: "Identity-checked badge" },
  { icon: LockIcon, title: "Secure payments", text: "JazzCash, Easypaisa and cards" },
  { icon: ChatIcon, title: "Direct contact", text: "Call or chat with sellers" },
];

export function TrustStrip() {
  return (
    <section aria-label="Why AutoNest" className="border-b border-slate-200 bg-white">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 py-6 sm:py-8 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-500/10 text-accent-600">
                <Icon width={20} height={20} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{title}</p>
                <p className="text-xs text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
