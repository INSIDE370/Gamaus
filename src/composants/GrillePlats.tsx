/** Grille de plats avec une variante compacte et un état vide. */
import type { Product } from "../modeles";
import { ProductCard } from "./CartePlat";

export function ProductGrid({
  products,
  compact = false,
}: {
  products: Product[];
  compact?: boolean;
}) {
  if (products.length === 0) {
    return <p className="text-charbon/70">Aucun plat dans cette catégorie pour le moment.</p>;
  }

  return (
    <ul
      className={
        compact
          ? "grid grid-cols-1 gap-3 md:grid-cols-2"
          : "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"
      }
    >
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} compact={compact} />
        </li>
      ))}
    </ul>
  );
}
