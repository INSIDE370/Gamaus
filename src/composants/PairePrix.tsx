/** Regroupe les tarifs identiques et précise les modes de service concernés. */
import type { Product } from "../modeles";
import { formatPrice } from "../outils/prix";

function joinLabels(labels: string[]) {
  if (labels.length <= 1) return labels[0] ?? "";
  if (labels.length === 2) return `${labels[0]} et ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} et ${labels.at(-1)}`;
}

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
  const alignClass = align === "end" ? "items-end text-right" : "items-start text-left";
  const amount =
    size === "lg"
      ? "font-display text-3xl font-bold tabular-nums leading-none"
      : "font-display text-lg font-bold tabular-nums leading-none";
  const label = "mt-1 max-w-[11rem] text-[10px] font-bold leading-tight tracking-[0.12em] uppercase";
  const lines: { value: number; labels: string[] }[] = [];

  const add = (value: number | undefined, name: string) => {
    if (value == null) return;
    const existing = lines.find((line) => line.value === value);
    if (existing) existing.labels.push(name);
    else lines.push({ value, labels: [name] });
  };

  add(product.price, "Livraison");
  add(product.pricePickup, "À emporter");
  add(product.priceOnsite, "Sur place");

  if (inline) {
    return (
      <div className="flex flex-col gap-1">
        {lines.map((line) => {
          const livraisonSeule = line.labels.length === 1 && line.labels[0] === "Livraison";
          return (
            <p key={line.labels.join("-")} className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-lg font-bold tabular-nums leading-none">{formatPrice(line.value)}</span>
              <span className={`text-[11px] font-bold tracking-[0.08em] uppercase ${livraisonSeule ? "text-terre" : "text-charbon/55"}`}>
                {joinLabels(line.labels)}
              </span>
            </p>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-2 ${alignClass}`}>
      {lines.map((line) => (
        <div key={line.labels.join("-")}>
          <p className={amount}>{formatPrice(line.value)}</p>
          <p className={`${label} ${line.labels[0] === "Livraison" ? "text-terre" : "text-charbon/55"}`}>
            {joinLabels(line.labels)}
          </p>
        </div>
      ))}
    </div>
  );
}
