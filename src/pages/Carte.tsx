// Page de la carte : filtre les produits et reprend le mode de service choisi dans l’URL.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../composants/Bouton";
import { CategoryFilter } from "../composants/FiltreCategories";
import { MenuSheet } from "../composants/FeuilleCarte";
import { Offers } from "../composants/Offres";
import { useCart } from "../hooks/usePanier";
import { useProducts } from "../hooks/usePlats";
import { usePageMeta } from "../outils/referencement";

export function MenuPage() {
  const [params] = useSearchParams();
  const { setFulfillment } = useCart();
  const [category, setCategory] = useState("tout");
  const products = useProducts(category);
  const service = params.get("service");

  useEffect(() => {
    // Le lien d’entrée peut présélectionner livraison, retrait ou service sur place.
    if (service === "livraison" || service === "emporter" || service === "surplace") setFulfillment(service);
  }, [service, setFulfillment]);

  usePageMeta(
    "La carte | Restaurant africain GAMAUS à Aulnay-sous-Bois et Drancy",
    "Carte GAMAUS à Aulnay-sous-Bois et Drancy : poulet braisé, yassa, thiéb, mafé, alloco et menus à partager. Puis commande en livraison ou à emporter.",
    "/carte",
  );

  return (
    <>
      <header className="bg-paper">
        <div className="mx-auto w-full max-w-7xl px-3 pt-6 pb-6 sm:px-4 sm:pt-10 sm:pb-8 md:px-8 md:pt-12">
          <div className="menu-rise grid items-center gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-8">
            <div className="flex flex-col justify-center">
              <p className="eyebrow">GAMAUS · Aulnay-sous-Bois & Drancy</p>
              <h1 className="big-title">
                La <em>carte</em>
              </h1>
              <p className="mt-4 text-base leading-relaxed text-ink/80 sm:text-lg">
              Découvrez une cuisine généreuse aux saveurs de l'Afrique.<br />
              
              <br />Du poulet braisé au charbon au mafé, en passant par le yassa et le thiéboudienne, trouvez votre prochain plat préféré.<br />

               <br /> Sur place, à emporter ou en livraison : faites-vous plaisir !<br />
              </p>
            </div>
            <div className="overflow-hidden border-4 border-ink bg-ink shadow-[8px_8px_0_#140d08]">
              <video
                className="hero-video aspect-[16/10] max-h-[16rem] w-full object-cover sm:max-h-[20rem] lg:aspect-[16/9] lg:max-h-[22rem]"
                autoPlay
                muted
                loop
                playsInline
                aria-label="Vidéo de la carte GAMAUS"
              >
                <source src="/videos/instagram/DaQc4EIDQag.mp4" type="video/mp4" />
              </video>
            </div>
          </div>
        </div>
      </header>

      <div className="sticky top-[3.75rem] z-20 border-b-[3px] border-ink bg-paper sm:top-[4.25rem] md:top-[4.5rem]">
        <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4 sm:py-2.5 md:px-8 md:py-3">
          <CategoryFilter value={category} onChange={setCategory} />
        </div>
      </div>

      <div className="mx-auto max-w-7xl bg-paper px-3 py-6 sm:px-4 sm:py-10 md:px-8 md:py-14">
        {category === "tout" ? (
          <div className="mb-8 sm:mb-14">
            <Offers />
          </div>
        ) : null}
        <MenuSheet key={category} products={products} />

        <div className="menu-rise mt-10 flex flex-col items-start justify-between gap-4 border-4 border-ink bg-ink px-4 py-6 text-paper shadow-[8px_8px_0_#ff4a1c] sm:mt-14 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-8 md:px-10">
          <div>
            <p className="font-display text-3xl uppercase sm:text-4xl">Prêt à <span className="text-sun">commander</span> ?</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-paper/75">
              Livraison ou à emporter. Les accompagnements se choisissent sur la fiche du plat.
            </p>
          </div>
          <Button href="/panier" variant="sun" className="w-full sm:w-auto">
            Voir le panier
          </Button>
        </div>
      </div>    </>
  );
}
