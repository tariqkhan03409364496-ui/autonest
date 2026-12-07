import { logEmpty } from "@/lib/data/safe";
import { EmptyState } from "@/components/ui/empty-state";
import { StarIcon } from "@/components/ui/icons";
import { Section, SectionHeader } from "@/components/ui/section";
import { getPlatformReviews } from "@/lib/data/reviews";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5 text-accent-500" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon key={i} width={18} height={18} fill={i < rating ? "currentColor" : "none"} />
      ))}
    </div>
  );
}

export async function ReviewsSection() {
  const reviews = await getPlatformReviews(6).catch(logEmpty);

  return (
    <Section aria-labelledby="reviews-heading">
      <SectionHeader
        id="reviews-heading"
        eyebrow="Reviews"
        title="What our customers say"
        description="Real reviews from AutoNest buyers and sellers, checked by our team before they appear."
      />
      {reviews.length > 0 ? (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <li key={r.id}>
              <figure className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <Stars rating={r.rating} />
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink">
                  &ldquo;{r.comment}&rdquo;
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <span
                    aria-hidden
                    className="flex size-9 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-accent-400"
                  >
                    {r.authorName.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold text-ink">{r.authorName}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<StarIcon width={24} height={24} />}
          title="Reviews are on their way"
          description="Reviews from our first buyers and sellers will appear here once they are approved."
        />
      )}
    </Section>
  );
}
