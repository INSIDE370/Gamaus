// Page panier : réunit le contenu de la commande et le choix du mode de service.
import { CartPanel } from "../composants/Panier";
import { ServiceMode } from "../composants/ModeService";
import { ServiceDetails } from "../composants/ParcoursService";
import { usePageMeta } from "../outils/referencement";

export function CartPage() {
  usePageMeta(
    "Panier | GAMAUS Aulnay-sous-Bois",
    "Prépare ta commande GAMAUS : poulet braisé, yassa, thiéb et accompagnements. Livraison ou click & collect à Aulnay-sous-Bois.",
    "/panier",
  );

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <div className="menu-rise grid items-stretch overflow-hidden border-4 border-ink bg-ink text-paper shadow-[8px_8px_0_#ff4a1c] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div className="flex flex-col justify-center px-6 py-6 md:px-8 md:py-8">
          <p className="font-display text-sm tracking-[0.18em] text-sun uppercase">Panier</p>
          <h1 className="mt-2 font-display text-5xl leading-[0.95] font-normal uppercase md:text-6xl">Prêt à <span className="text-sun">goûter</span> ?</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-paper/80">
            Tu choisis le mode, tu indiques l’adresse ou le restaurant, puis tu valides.
          </p>
        </div>
        <img
          src="/images/panier-gamaus.jpg"
          alt="Boîtes GAMAUS, poulet braisé et sac de livraison"
          className="aspect-video h-full w-full border-t-4 border-ink object-cover lg:border-t-0 lg:border-l-4"
        />
      </div>
      <div className="mt-6 space-y-4">
        <ServiceMode />
        <ServiceDetails />
      </div>
      <div className="mt-4">
        <CartPanel />
      </div>
    </section>
  );
}
