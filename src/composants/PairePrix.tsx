/** Affiche le prix du plat, sans distinguer livraison et sur place. */
import type { Product } from "../modeles";
import { formatPrice } from "../outils/prix";

export function PricePair({
  product,
  align = "end",
  size = "md",
  inline = false,
}: {
  product: Product;
  align?: "start" | "end";
  size?: "md" | "lg";
  inline?: boolean;
}) {
  const valeur = product.pricePickup ?? product.priceOnsite ?? product.price;
  const alignClass = align === "end" ? "text-right" : "text-left";
  const amount = inline
    ? "prix-serre font-display text-lg font-bold tabular-nums leading-none whitespace-nowrap"
    : size === "lg"
      ? "prix-serre font-display text-3xl font-bold tabular-nums leading-none whitespace-nowrap"
      : "prix-serre font-display text-lg font-bold tabular-nums leading-none whitespace-nowrap";

  return <p className={`${amount} ${alignClass}`}>{formatPrice(valeur)}</p>;
}
