import { logEmpty } from "@/lib/data/safe";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { BadgeCheckIcon, LockIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { siteConfig } from "@/config/site";
import { getBrands, getCities } from "@/lib/data/catalog";
import { HeroSearch } from "./hero-search";

const popularSearches = [
  { label: "Toyota Corolla", href: "/cars?brand=toyota&model=corolla" },
  { label: "Honda Civic", href: "/cars?brand=honda&model=civic" },
  { label: "Suzuki Alto", href: "/cars?brand=suzuki&model=alto" },
  { label: "Honda City", href: "/cars?brand=honda&model=city" },
  { label: "Kia Sportage", href: "/cars?brand=kia&model=sportage" },
];

const promises = [
  { icon: ShieldCheckIcon, title: "Every ad is checked", text: "Our team reviews each advertisement before it is published." },
  { icon: BadgeCheckIcon, title: "Verified sellers", text: "Look for the badge to deal with sellers we have verified." },
  { icon: LockIcon, title: "Private by default", text: "Seller numbers are shared only with serious, paying buyers." },
];

export async function Hero() {
  const [brands, cities] = await Promise.all([getBrands().catch(logEmpty), getCities().catch(logEmpty)]);

  return (
    <section className="relative isolate overflow-hidden bg-navy-900 text-white">
      {siteConfig.heroImage ? (
        <>
          <Image
            src={siteConfig.heroImage}
            alt={siteConfig.heroImageAlt}
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover"
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950 via-navy-950/85 to-navy-950/30" />
        </>
      ) : (
        <div aria-hidden className="absolute inset-0 -z-10">
          <div className="absolute -right-40 -top-40 size-[36rem] rounded-full bg-accent-500/15 blur-3xl" />
          <div className="absolute -bottom-48 -left-32 size-[32rem] rounded-full bg-navy-600/50 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        </div>
      )}

      <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.35fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-accent-500/40 bg-accent-500/10 px-3 py-1 text-sm font-medium text-accent-300">
            <span className="size-2 rounded-full bg-accent-500" aria-hidden />
            Pakistan&rsquo;s car marketplace
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">
            Find your next car. <span className="text-accent-500">Sell yours faster.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
            New and used cars from sellers across Pakistan, every advertisement checked by our team.
          </p>

          <HeroSearch brands={brands} cities={cities} />

          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-400">Popular:</span>
            {popularSearches.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="rounded-full border border-white/15 px-3 py-1 text-slate-200 transition-colors hover:border-accent-500 hover:text-accent-300"
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        <ul className="hidden gap-4 lg:grid">
          {promises.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="flex gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-500/15 text-accent-400">
                <Icon width={22} height={22} />
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
