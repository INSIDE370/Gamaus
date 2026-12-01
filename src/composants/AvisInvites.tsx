/** Sélection d’avis clients publiés, mise en scène sur la page d’accueil. */
import { Link } from "react-router-dom";
import { useAvisPublies } from "../hooks/useAvis";

const maxReviews = 6;

const cardStyles = [
  "bg-paper -rotate-[0.8deg]",
  "bg-sun rotate-[0.6deg]",
  "bg-paper",
  "bg-paper -rotate-[0.8deg]",
  "bg-ink text-paper",
  "bg-sun rotate-[0.6deg]",
];

export function GuestReviews() {
  const reviews = useAvisPublies().slice(0, maxReviews);

  return (
    <section id="avis" className="scroll-mt-24 overflow-hidden bg-paper-2 py-20 md:py-28" aria-labelledby="avis-titre">
      <div className="mx-auto w-full max-w-[1312px] px-4">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Avis clients</p>
            <h2 id="avis-titre" className="big-title">
              Ils en <em>parlent.</em>
            </h2>
          </div>
          <p className="max-w-[30ch] font-semibold">Citations Google et Uber Eats, et avis lus avant publication.</p>
        </div>

        {reviews.length === 0 ? (
          <p className="border-[3px] border-ink bg-paper p-6 font-semibold shadow-[5px_5px_0_var(--color-ink)]">
            Aucun avis publié pour le moment.
          </p>
        ) : (
          <ul className="columns-1 gap-6 md:columns-2 lg:columns-3">
            {reviews.map((review, index) => {
              const short = review.text.length < 90;
              return (
                <li key={review.id} className="mb-6 break-inside-avoid pt-6">
                  <figure
                    className={`relative border-[3px] border-ink px-6 pt-[26px] pb-[22px] shadow-[5px_5px_0_var(--color-ink)] ${cardStyles[index % cardStyles.length]}`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-7 left-4 font-display text-[90px] leading-none text-fire"
                    >
                      “
                    </span>
                    <blockquote
                      className={
                        short
                          ? "font-display text-[34px] leading-none font-normal uppercase"
                          : "text-base leading-normal font-semibold"
                      }
                    >
                      {review.text}
                    </blockquote>
                    {typeof review.rating === "number" ? (
                      <p className="mt-3 text-fire" aria-label={`${review.rating} sur 5`}>
                        {"★".repeat(review.rating)}
                        <span className="opacity-25">{"★".repeat(5 - review.rating)}</span>
                      </p>
                    ) : null}
                    <figcaption className="mt-4 flex items-center justify-between gap-3 border-t-2 border-dashed border-current pt-3 text-[13px]">
                      <b className="font-display text-xl font-normal uppercase">{review.author}</b>
                      <span className="flex flex-wrap items-center justify-end gap-2">
                        {review.date}
                        <span className="rounded-full border-2 border-current px-2 py-[3px] text-[11px] font-extrabold tracking-[0.12em] uppercase">
                          {review.source}
                        </span>
                      </span>
                    </figcaption>
                  </figure>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-14 flex justify-center">
          <Link to="/avis" className="btn ghost">
            Tous les avis →
          </Link>
        </div>
      </div>
    </section>
  );
}
