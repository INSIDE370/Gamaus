// Expose les plats de la carte courante, avec un filtre facultatif par catégorie.
// Le résultat est recalculé seulement quand la carte ou le filtre change.
import { useMemo } from "react";
import { useCatalogue } from "./useCarte";

export function useProducts(category = "tout") {
  const { produits } = useCatalogue();
  return useMemo(() => {
    if (category === "tout") return produits;
    return produits.filter((product) => product.category === category);
  }, [category, produits]);
}
