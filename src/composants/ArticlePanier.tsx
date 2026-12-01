/** Ligne de panier avec options, prix unitaire et réglage de la quantité. */
import { categories } from "../donnees/categories";
import { getProduct } from "../donnees/plats";
import { dishImage } from "../donnees/visuels";
import { useCart, unitPrice } from "../hooks/usePanier";
import type { CartLine } from "../modeles";
import { formatPrice } from "../outils/prix";

function optionText(line: CartLine) {
  const product = getProduct(line.productId);
  if (!product) return [];
  return line.options.flatMap((selected) => {
    const group = product.options.find((option) => option.id === selected.groupId);
    const choice = group?.choices.find((item) => item.id === selected.choiceId);
    return choice ? [`${choice.name}`] : [];
  });
}

export function CartItem({ line }: { line: CartLine }) {
  const product = getProduct(line.productId);
  const { setQuantity, removeItem, fulfillment } = useCart();
  if (!product) return null;
  const category = categories.find((item) => item.id === product.category)?.name;

  return (
    <article className="grid grid-cols-[4.5rem_1fr_auto] gap-3 border-b-2 border-ink/20 py-4">
      <img
        src={dishImage(product)}
        alt=""
        className={`h-[4.5rem] w-[4.5rem] border-2 border-ink ${product.category === "boissons" ? "bg-paper object-contain p-1" : "object-cover"}`}
      />
      <div>
        <p className="text-[11px] font-bold tracking-[0.14em] text-leaf uppercase">{category}</p>
        <h3 className="font-display text-xl font-bold">{product.name}</h3>
        {optionText(line).length > 0 ? (
          <p className="mt-1 text-sm text-ink/70">{optionText(line).join(" · ")}</p>
        ) : null}
        <p className="mt-2 text-sm font-semibold">
          {formatPrice(unitPrice(line.productId, line.options, fulfillment))}
          <span className="ml-2 text-[10px] font-bold tracking-[0.14em] text-leaf uppercase">
            {fulfillment === "surplace" && product.priceOnsite != null
              ? "Sur place"
              : fulfillment === "emporter" && product.pricePickup != null
                ? "À emporter"
                : "Livraison"}
          </span>
        </p>
      </div>
      <div className="flex flex-col items-end justify-between">
        <button type="button" className="text-sm underline" onClick={() => removeItem(line.lineId)}>
          Supprimer
        </button>
        <div className="inline-flex items-center rounded-full border-2 border-ink bg-paper font-display">
          <button
            type="button"
            className="min-h-11 min-w-11"
            aria-label={`Diminuer ${product.name}`}
            onClick={() => setQuantity(line.lineId, line.quantity - 1)}
          >
            −
          </button>
          <span key={line.quantity} className="qty-pop min-w-6 text-center font-semibold">
            {line.quantity}
          </span>
          <button
            type="button"
            className="min-h-11 min-w-11"
            aria-label={`Augmenter ${product.name}`}
            onClick={() => setQuantity(line.lineId, line.quantity + 1)}
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}
