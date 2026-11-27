import { useMemo } from "react";
import { useCatalogue } from "./useCarte";

export function useProducts(category = "tout") {
  const { produits } = useCatalogue();
  return useMemo(() => {
    if (category === "tout") return produits;
    return produits.filter((product) => product.category === category);
  }, [category, produits]);
}
