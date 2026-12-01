// Comptoir de commande : associe la carte filtrable au panier sur un même écran.
import { useState } from "react";
import { CategoryFilter } from "../composants/FiltreCategories";
import { ProductGrid } from "../composants/GrillePlats";
import { RestaurantBar } from "../composants/BandeauRestaurant";
import { CartPanel } from "../composants/Panier";
import { JsonLd } from "../composants/DonneesStructurees";
import { useProducts } from "../hooks/usePlats";
import { restaurant } from "../donnees/restaurant";
import { usePageMeta } from "../outils/referencement";

export function OrderDesk({ page }: { page: "home" | "carte" }) {
  const [category, setCategory] = useState("tout");
  const products = useProducts(category);
  const isHome = page === "home";

  usePageMeta(
    isHome
      ? "GAMAUS | Commander en livraison à Aulnay-sous-Bois"
      : "Carte et commande | GAMAUS Aulnay-sous-Bois",
    `Commande GAMAUS : poulet braisé, yassa, thiéb et mafé. Livraison Uber Eats ou retrait au ${restaurant.address.street}, ${restaurant.address.postalCode} ${restaurant.address.city}.`,
    isHome ? "/" : "/carte",
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 md:px-8 md:py-8">
      {isHome ? <JsonLd /> : null}
      <RestaurantBar title={isHome ? "GAMAUS" : "La carte"} />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div id="carte">
          <div className="sticky top-[4.25rem] z-20 -mx-4 bg-ivoire/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:bg-transparent lg:px-0">
            <CategoryFilter value={category} onChange={setCategory} />
          </div>
          <div className="mt-4">
            <ProductGrid products={products} />
          </div>
          <p className="mt-6 text-xs text-charbon/55">{restaurant.priceNote}</p>
        </div>
        <aside className="hidden lg:block lg:sticky lg:top-24">
          <CartPanel />
        </aside>
      </div>
    </div>
  );
}
