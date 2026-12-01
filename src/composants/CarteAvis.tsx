/** Carte réutilisable pour afficher un avis client et sa note. */
import type { Review } from "../modeles";

export function ReviewCard({ review, compact = false }: { review: Review; compact?: boolean }) {
  return (
    <figure
      className={`flex h-full flex-col border-2 border-ink bg-white shadow-[4px_4px_0_#140d08] ${
        compact ? "p-4" : "p-6"
      }`}
    >
      <span aria-hidden="true" className={`font-display leading-none text-fire ${compact ? "text-4xl" : "text-6xl"}`}>
        “
      </span>
      <blockquote className={`mt-1 flex-1 text-sm leading-relaxed font-medium text-ink/85 ${compact ? "line-clamp-5" : ""}`}>
        {review.text}
      </blockquote>
      {typeof review.rating === "number" ? (
        <p className="mt-4 text-sun" aria-label={`${review.rating} sur 5`}>
          {"★".repeat(review.rating)}
          <span className="text-ink/20">{"★".repeat(5 - review.rating)}</span>
        </p>
      ) : null}
      <figcaption className="mt-4 border-t-2 border-dashed border-ink/25 pt-3">
        <span className="block font-sans text-base font-extrabold text-ink uppercase">{review.author}</span>
        <span className="mt-1 block text-xs font-semibold text-ink/60">
          {review.date} · {review.source}
        </span>
      </figcaption>
    </figure>
  );
}
