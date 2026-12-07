// Temporary Stage 2 homepage. Replaced by the full homepage in Stage 4.

const features = [
  {
    title: "Buy with confidence",
    text: "Every advertisement is checked by our team before it goes live.",
  },
  {
    title: "Sell faster",
    text: "Post your car with photos and full specifications in minutes.",
  },
  {
    title: "Verified sellers",
    text: "Look for the verified badge to deal with trusted sellers.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-navy-900 text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <span className="font-display text-xl font-bold">
            Auto<span className="text-accent-500">Nest</span>
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-accent-500/40 bg-accent-500/10 px-3 py-1 text-sm font-medium text-accent-300">
            <span className="size-2 rounded-full bg-accent-500" aria-hidden />
            Launching soon
          </p>

          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
            Pakistan&rsquo;s trusted marketplace to{" "}
            <span className="text-accent-500">buy and sell cars</span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-300">
            New and used cars from verified sellers in every major city. We are
            building AutoNest right now. Check back soon.
          </p>

          <ul className="mt-12 grid gap-4 sm:grid-cols-3 sm:gap-6">
            {features.map((feature) => (
              <li
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-navy-800 p-6"
              >
                <h2 className="text-lg font-semibold">{feature.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {feature.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 text-sm text-slate-400 sm:px-6 lg:px-8">
          &copy; AutoNest. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
