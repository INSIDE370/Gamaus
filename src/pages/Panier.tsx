// Page panier : réunit le contenu de la commande et le choix du mode de service.
import { CartPanel } from "../composants/Panier";
import { ServiceMode } from "../composants/ModeService";
import { ServiceDetails } from "../composants/ParcoursService";
import { OrderHistory } from "../composants/HistoriqueCommandes";
import { usePageMeta } from "../outils/referencement";

export function CartPage() {
  usePageMeta(
    "Panier | GAMAUS Aulnay-sous-Bois",
    "Prépare ta commande GAMAUS : poulet braisé, yassa, thiéb et accompagnements. Livraison ou click & collect à Aulnay-sous-Bois.",
    "/panier",
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">
      <div className="menu-rise grid overflow-hidden rounded-[1.6rem] bg-leaf text-paper shadow-carte md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col justify-center px-6 py-8 md:px-10 md:py-10">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-sun px-4 py-1.5 font-display text-sm tracking-[0.14em] text-ink uppercase">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 8H6.2" />
              <circle cx="9.5" cy="19" r="1.5" />
              <circle cx="17" cy="19" r="1.5" />
            </svg>
            Panier
          </span>
          <h1 className="mt-5 font-display text-5xl leading-[0.95] font-normal uppercase md:text-6xl">
            Prêt à
            <br />
            <span className="text-sun">goûter ?</span>
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-paper/85">
            Tu choisis le mode qui t’indique l’adresse ou le restaurant, puis tu valides.
          </p>
        </div>
        <div className="relative min-h-56 md:min-h-72">
          <img
            src="/images/panier-gamaus.jpg"
            alt="Boîtes GAMAUS, poulet braisé et sac de livraison"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-leaf via-leaf/30 to-transparent" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-6">
        <ServiceMode maquette />
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-4">
          <ServiceDetails maquette />
          <CartPanel maquette />
        </div>
        <div className="lg:sticky lg:top-24">
          <OrderHistory />
        </div>
      </div>
    </section>
  );
}
