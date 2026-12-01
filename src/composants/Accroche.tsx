/** Accroche de la page d’accueil, avec l’offre phare et les accès à la commande. */
import { useNavigate } from "react-router-dom";
import { getProduct } from "../donnees/plats";
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { getOpeningStatus } from "../outils/horaires";
import { formatPrice } from "../outils/prix";
import { useProductSheet } from "../hooks/useFichePlat";
import { useCart } from "../hooks/usePanier";
import { Button } from "./Bouton";

export function Hero() {
  const poulet = getProduct("poulet-entier");
  const { openProduct } = useProductSheet();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const prixPlace = poulet?.pricePickup ?? poulet?.price;

  function commanderPoulet() {
    if (!poulet) return;
    if (poulet.options.length > 0) {
      openProduct(poulet.id);
      return;
    }
    addItem(poulet.id, 1, []);
    navigate("/panier");
  }

  return (
    <section className="relative overflow-hidden px-4 pt-10 pb-20 md:px-8 md:pt-12 md:pb-24">
      <div
        aria-hidden="true"
        className="sun-rays pointer-events-none absolute -top-[200px] -right-[240px] h-[700px] w-[700px] rounded-full"
      />
      <div className="relative mx-auto grid max-w-[1280px] items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <span className="inline-flex -rotate-[1.5deg] items-center gap-2.5 bg-ink px-3.5 py-2 text-[13px] font-extrabold tracking-[0.18em] text-sun uppercase">
            ✺ Du Maroc au Sénégal
          </span>
          <h1 className="font-display mt-5 text-[clamp(3.5rem,11.5vw,11rem)] leading-[0.86] font-normal tracking-[-0.01em] uppercase">
            <span className="block">Les saveurs</span>
            <span className="block text-fire">de l'Afrique,</span>
            <span className="block">
              <span
                className="text-transparent"
                style={{ WebkitTextStroke: "3px var(--color-ink)" }}
              >
                réinventées
              </span>
              <span className="font-hand ml-1 inline-block -translate-y-[0.35em] -rotate-6 text-[0.42em] tracking-normal text-leaf normal-case">
                au charbon
              </span>
            </span>
          </h1>
          <p className="mt-5 max-w-[30ch] text-lg font-semibold md:text-[22px]">{restaurant.promise}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Button href="/carte">Commander maintenant</Button>
            <Button href="/carte" variant="ghost">
              Voir les plats
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {spots.map((spot) => {
              const status = getOpeningStatus(new Date(), spot.hours);
              const short = spot.city.split("-")[0] ?? spot.city;
              return (
                <span key={spot.id} className="pill-status">
                  <span className={`dot ${status.open ? "on" : ""}`} aria-hidden="true" />
                  <b>{short}</b>
                  <span className="font-normal opacity-80">{status.detail}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="relative mx-auto aspect-[4/5] w-[86%] max-w-[440px] lg:mx-0 lg:w-full lg:max-w-none">
          <div className="absolute inset-[6%_-6%_-6%_6%] -rotate-4 border-4 border-ink bg-leaf" />
          <div className="absolute inset-0 rotate-3 overflow-hidden border-4 border-ink bg-sun shadow-[12px_12px_0_var(--color-ink)]">
            <img
              src="/images/offres-cheffe.jpg"
              alt="Cheffe présentant un poulet braisé"
              className="h-full w-full -rotate-3 scale-[1.12] object-cover"
            />
          </div>
          <div className="font-hand absolute -top-7 -right-1.5 z-3 border-[3px] border-ink bg-paper px-3.5 py-1 text-[30px] rotate-6">
            Fait maison 🔥
          </div>
          {poulet && prixPlace != null ? (
            <button
              type="button"
              onClick={commanderPoulet}
              className="sticker-wob absolute -left-5 bottom-10 z-3 grid h-[116px] w-[116px] place-content-center rounded-full border-4 border-ink bg-fire text-center text-paper shadow-[5px_5px_0_var(--color-ink)] md:-left-10 md:bottom-10 md:h-[150px] md:w-[150px]"
              aria-label={`Ajouter ${poulet.name} au panier, ${formatPrice(prixPlace)} sur place`}
            >
              <span className="font-sans text-[11px] font-extrabold tracking-[0.12em] uppercase">Poulet entier</span>
              <strong className="font-display block text-[30px] font-normal md:text-[40px]">{formatPrice(prixPlace)}</strong>
              <span className="font-sans text-[11px] font-extrabold tracking-[0.12em] uppercase">sur place</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
