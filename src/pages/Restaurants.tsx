// Pages des restaurants : affiche les adresses, horaires et informations propres à chaque établissement.
import { Link, useParams } from "react-router-dom";
import { Button } from "../composants/Bouton";
import { accepteSurPlace, getSpot, spots, type Spot } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { useOuverture } from "../hooks/useOuverture";
import { resumeHoraires } from "../outils/horaires";
import { usePageMeta } from "../outils/referencement";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function SpotCity({ city }: { city: string }) {
  const index = city.indexOf("-");
  if (index < 0 || city.length < 12) return <>{city}</>;
  return (
    <>
      {city.slice(0, index + 1)}
      <br />
      {city.slice(index + 1)}
    </>
  );
}

function StatutSalle({ spot }: { spot: Spot }) {
  const status = useOuverture(spot.hours);
  const texte = status
    ? `${status.open ? "Ouvert" : "Fermé"} · ${status.detail.replace(", heure de France", "").toLowerCase()}`
    : resumeHoraires(spot.hours);
  return (
    <span className="pill-status absolute top-3.5 right-3.5">
      <span className={`dot ${status?.open ? "on" : ""}`} aria-hidden="true" />
      <span>{texte}</span>
    </span>
  );
}

export function RestaurantCards() {
  return (
    <ul className="grid gap-7 lg:grid-cols-2">
      {spots.map((spot) => {
        return (
          <li key={spot.id}>
            <article className="grid h-full grid-rows-[220px_auto] border-4 border-ink bg-paper shadow-[8px_8px_0_var(--color-ink)] md:grid-rows-[280px_auto]">
              <div className={`relative overflow-hidden border-b-4 border-ink ${spot.id === "drancy" ? "bg-plum" : "bg-paper-2"}`}>
                <img src={spot.image} alt={spot.imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                <h3 className="absolute bottom-3.5 left-[18px] font-display text-[clamp(40px,5vw,66px)] leading-[0.9] font-normal text-paper uppercase [text-shadow:3px_3px_0_var(--color-ink)]">
                  <SpotCity city={spot.city} />
                </h3>
                <StatutSalle spot={spot} />
              </div>
              <div className="grid gap-x-6 gap-y-4 px-6 pt-[22px] pb-[26px] sm:grid-cols-2">
                <div>
                  <small className="mb-1 block text-[11px] font-extrabold tracking-[0.18em] text-fire uppercase">Adresse</small>
                  <p className="font-semibold">
                    {spot.street}
                    <br />
                    {spot.postalCode} {spot.city}
                  </p>
                </div>
                <div>
                  <small className="mb-1 block text-[11px] font-extrabold tracking-[0.18em] text-fire uppercase">Horaires</small>
                  <p className="font-semibold">{resumeHoraires(spot.hours)}</p>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-3 sm:col-span-2">
                  <a href={spot.mapsDirections} target="_blank" rel="noopener noreferrer" className="btn sm">
                    Itinéraire
                  </a>
                  <Link to={`/restaurants/${spot.id}`} className="btn sm ghost">
                    Voir le resto
                  </Link>
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

export function RestaurantsPage() {
  const adresses = spots.map((spot) => `${spot.street} à ${spot.city}`).join(", et ");
  usePageMeta(
    "Nos restaurants | GAMAUS à Aulnay-sous-Bois et Drancy",
    `Deux adresses GAMAUS : ${adresses}. Horaires, téléphone et commande.`,
    "/restaurants",
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">
      <div className="menu-rise mx-auto max-w-3xl rounded-[1.4rem] bg-charbon px-6 py-6 text-center text-ivoire shadow-carte md:px-10 md:py-8">
        <p className="text-xs font-bold tracking-[0.18em] text-safran uppercase">Deux adresses</p>
        <h1 className="mt-2 font-display text-4xl leading-none font-bold tracking-[0.1em] md:text-5xl">Nos restaurants</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ivoire/75">
          La même cuisine, deux salles. Tu choisis la table la plus proche.
        </p>
      </div>
      <div className="mt-8">
        <RestaurantCards />
      </div>
    </section>
  );
}

export function RestaurantPage() {
  const { id } = useParams();
  const spot = id ? getSpot(id) : undefined;

  usePageMeta(
    spot ? `GAMAUS ${spot.city} | Adresse, horaires et commande` : "Restaurant | GAMAUS",
    spot
      ? `GAMAUS, ${spot.street}, ${spot.postalCode} ${spot.city}. Téléphone, horaires, carte et commande.`
      : "Cette adresse GAMAUS n'existe pas.",
    spot ? `/restaurants/${spot.id}` : "/restaurants",
  );

  if (!spot) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <h1 className="font-display text-5xl font-extrabold">Cette adresse n'existe pas.</h1>
        <Link to="/restaurants" className="mt-6 inline-block font-semibold underline">
          Voir les restaurants
        </Link>
      </div>
    );
  }

  const data = {
    "@context": "https://schema.org",
    "@type": ["Restaurant", "LocalBusiness"],
    name: `GAMAUS ${spot.city}`,
    url: `https://gamaus.fr/restaurants/${spot.id}`,
    telephone: spot.phoneTel,
    servesCuisine: "Cuisine africaine",
    address: {
      "@type": "PostalAddress",
      streetAddress: spot.street,
      postalCode: spot.postalCode,
      addressLocality: spot.city,
      addressCountry: "FR",
    },
    openingHoursSpecification: spot.hours
      .filter((entry) => entry.open && entry.close)
      .map((entry) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: days[entry.day],
        opens: entry.open,
        closes: entry.close,
      })),
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />
      <section className="relative isolate overflow-hidden text-ivoire">
        <img src={spot.image} alt={spot.imageAlt} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-charbon/80 via-charbon/50 to-charbon/15" aria-hidden="true" />
        <div className="mx-auto flex min-h-[26rem] w-full max-w-7xl items-center px-4 py-14 md:min-h-[34rem] md:px-8 md:py-20">
        <div className="min-w-0 max-w-2xl">
          <p className="text-xs font-bold tracking-[0.18em] text-safran uppercase">GAMAUS</p>
          <h1 className="mt-3 font-display text-5xl leading-none font-bold tracking-[0.1em] sm:text-6xl">{spot.city}</h1>
          <p className="mt-5 text-lg leading-relaxed">
            <a className="underline underline-offset-4" href={spot.mapsDirections}>
              {spot.street}
              <br />
              {spot.postalCode} {spot.city}
            </a>
          </p>
          <a className="mt-3 inline-block text-lg font-semibold text-safran" href={`tel:${spot.phoneTel}`}>
            {spot.phoneDisplay}
          </a>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button href="/carte" variant="safran">
              Livraison
            </Button>
            <Button href="/carte" variant="ghost">
              Click & collect
            </Button>
          </div>
          {spot.id === "aulnay-sous-bois" ? (
            <a className="mt-4 inline-block text-sm font-semibold text-safran" href={spot.deliveryHref} target="_blank" rel="noopener noreferrer">
              Aussi sur Uber Eats
            </a>
          ) : (
            <a className="mt-4 inline-block text-sm font-semibold text-safran" href={spot.deliveryHref} target="_blank" rel="noopener noreferrer">
              Livraison Uber Eats
            </a>
          )}
        </div>
        </div>
      </section>

      <section className="border-t border-charbon/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 md:px-8 md:py-10">
          <div className="overflow-hidden rounded-[1.6rem] border border-charbon/10 bg-white shadow-carte">
            <iframe
              title={`Plan : GAMAUS, ${spot.street}, ${spot.postalCode} ${spot.city}`}
              src={spot.mapsEmbed}
              className="h-52 w-full border-0 md:h-64"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a href={spot.mapsPlace} target="_blank" rel="noopener noreferrer" className="block border-t border-charbon/10 px-5 py-4 text-sm font-bold text-terre">
              Ouvrir le plan
            </a>
          </div>
          <div>
            <h2 className="font-display text-4xl font-bold">Horaires</h2>
            <p className="mt-3 text-lg font-semibold">{resumeHoraires(spot.hours)}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {restaurant.practical.filter((item) => item !== "Sur place" || accepteSurPlace(spot.id)).map((item) => (
                <li key={item} className="rounded-full bg-sable px-3 py-1.5 text-sm font-semibold">
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <Button href={spot.reviewsHref} variant="vert">
                Voir les autres avis
              </Button>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
