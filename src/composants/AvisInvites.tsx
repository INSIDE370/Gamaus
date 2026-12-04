/** Sélection d’avis clients publiés, mise en scène sur la page d’accueil et la page Avis. */
import { Link } from "react-router-dom";
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { useAvisPublies } from "../hooks/useAvis";
import type { Review } from "../modeles";

/** Trois citations : Drancy, Uber Eats, puis Aulnay. */
export function selectionAvis(reviews: Review[]) {
  const drancy = reviews.find((review) => review.lieu === "drancy");
  const uber = reviews.find((review) => review.source === "Uber Eats");
  const aulnay = reviews.find((review) => review.lieu === "aulnay-sous-bois");
  return [drancy, uber, aulnay].filter((review): review is Review => Boolean(review));
}

const cardStyles = [
  "bg-paper -rotate-[0.8deg]",
  "bg-sun rotate-[0.6deg]",
  "bg-paper",
  "bg-paper -rotate-[0.8deg]",
  "bg-ink text-paper",
  "bg-sun rotate-[0.6deg]",
];

function lieuAvis(review: Review) {
  return spots.find((spot) => spot.id === review.lieu);
}

function nomCourt(id: string) {
  return id === "aulnay-sous-bois" ? "Aulnay" : "Drancy";
}

/** Lien vers la fiche d'avis du restaurant : Google pour les citations Google, Uber Eats pour les autres citations. */
function lienAvis(review: Review) {
  const lieu = lieuAvis(review) ?? spots.find((spot) => spot.id === "aulnay-sous-bois") ?? spots[0];
  if (review.source === "Google") return lieu?.reviewsHref;
  if (review.source === "Uber Eats") return restaurant.ratings.find((note) => note.source === "Uber Eats")?.href;
  return undefined;
}

export function GrilleAvis({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="columns-1 gap-6 md:columns-2 lg:columns-3">
      {reviews.map((review, index) => {
        const href = lienAvis(review);
        const contenu = (
          <figure
            className={`relative border-[3px] border-ink px-6 pt-[26px] pb-[22px] shadow-[5px_5px_0_var(--color-ink)] transition-transform ${
              href ? "group-hover:-translate-y-1" : ""
            } ${cardStyles[index % cardStyles.length]}`}
          >
            <span aria-hidden="true" className="absolute -top-7 left-4 font-display text-[90px] leading-none text-fire">
              “
            </span>
            <blockquote className="text-base leading-normal font-semibold">{review.text}</blockquote>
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
                  {lieuAvis(review) ? ` · ${nomCourt(lieuAvis(review)!.id)}` : ""}
                </span>
              </span>
            </figcaption>
          </figure>
        );
        return (
          <li key={review.id} className="mb-6 break-inside-avoid pt-6">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group block"
                aria-label={`Voir les avis ${review.source}${lieuAvis(review) ? ` ${nomCourt(lieuAvis(review)!.id)}` : ""} : ${review.author}`}
              >
                {contenu}
              </a>
            ) : (
              contenu
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function GuestReviews() {
  const reviews = selectionAvis(useAvisPublies());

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
          <GrilleAvis reviews={reviews} />
        )}

        <div className="mt-14 flex flex-wrap items-center justify-center gap-3">
          {spots.map((spot) => (
            <a key={spot.id} href={spot.reviewsHref} target="_blank" rel="noopener noreferrer" className={spot.id === "drancy" ? "btn leaf" : "btn"}>
              Avis Google · {nomCourt(spot.id)}
            </a>
          ))}
          <Link to="/avis" className="btn sun">
            Tous les avis →
          </Link>
        </div>
      </div>
    </section>
  );
}
