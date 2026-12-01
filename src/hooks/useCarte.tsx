// Fournit la carte et ses catégories à toute l'application.
// Le catalogue local reste disponible si le service de publication ne répond pas.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { categories } from "../donnees/categories";
import { poserLieux, type Spot } from "../donnees/lieux";
import { products, publierProduits } from "../donnees/plats";
import type { Category, Product } from "../modeles";

type Catalogue = { produits: Product[]; categories: Category[] };

const defaut: Catalogue = { produits: products, categories };
const CatalogueContext = createContext<Catalogue>(defaut);

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [catalogue, setCatalogue] = useState<Catalogue>(defaut);

  useEffect(() => {
    const controleur = new AbortController();
    // La carte est rechargée au retour sur la fenêtre ou après une publication.
    const charger = () => {
      void fetch("/api/carte", { cache: "no-store", signal: controleur.signal })
        .then((reponse) => reponse.json())
        .then((corps: { produits?: Product[]; categories?: Category[]; lieux?: Spot[] }) => {
          if (Array.isArray(corps.lieux) && corps.lieux.length > 0) poserLieux(corps.lieux);
          if (!Array.isArray(corps.produits) || corps.produits.length === 0) return;
          publierProduits(corps.produits);
          setCatalogue({
            produits: corps.produits,
            categories: Array.isArray(corps.categories) && corps.categories.length > 0 ? corps.categories : categories,
          });
        })
        .catch(() => undefined);
    };
    charger();
    window.addEventListener("focus", charger);
    window.addEventListener("gamaus-carte", charger);
    return () => {
      controleur.abort();
      window.removeEventListener("focus", charger);
      window.removeEventListener("gamaus-carte", charger);
    };
  }, []);

  return <CatalogueContext.Provider value={catalogue}>{children}</CatalogueContext.Provider>;
}

export function useCatalogue() {
  return useContext(CatalogueContext);
}
