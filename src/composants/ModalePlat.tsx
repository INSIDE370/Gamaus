/** Fiche détaillée d’un plat et modale de configuration avant ajout au panier. */
import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { categories } from "../donnees/categories";
import { getProduct } from "../donnees/plats";
import { useCart, unitPrice } from "../hooks/usePanier";
import { useProductSheet } from "../hooks/useFichePlat";
import type { Product, SelectedOption } from "../modeles";
import { dishImage } from "../donnees/visuels";
import { formatPrice } from "../outils/prix";
import { PricePair } from "./PairePrix";
import { Badge } from "./Pastille";
import { Button } from "./Bouton";

function initialOptions(product: Product): SelectedOption[] {
  return product.options
    .filter((group) => group.required && group.choices[0])
    .map((group) => ({ groupId: group.id, choiceId: group.choices[0].id }));
}

export function ProductDetail({
  product,
  onAdded,
  heading = "h2",
}: {
  product: Product;
  onAdded?: () => void;
  heading?: "h1" | "h2";
}) {
  const Title = heading;
  const navigate = useNavigate();
  const { addItem, fulfillment } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [options, setOptions] = useState<SelectedOption[]>(() => initialOptions(product));
  const total = unitPrice(product.id, options, fulfillment) * quantity;
  const missing = product.options.some(
    (group) => group.required && !options.some((option) => option.groupId === group.id),
  );

  return (
    <div className="grid gap-6 md:grid-cols-[1.05fr_0.95fr]">
      <div className="overflow-hidden border-4 border-ink bg-ink shadow-[8px_8px_0_var(--color-ink)]">
        <img
          src={dishImage(product)}
          alt={product.name}
          className={`h-full min-h-64 w-full ${product.category === "boissons" ? "bg-paper object-contain p-6" : "object-cover"}`}
        />
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {product.badge ? <Badge>{product.badge}</Badge> : null}
          <p className="text-xs font-semibold tracking-[0.16em] text-terre uppercase">
            {categories.find((category) => category.id === product.category)?.name}
          </p>
        </div>
        <Title className="display-md mt-3 text-charbon">
          {product.name}
        </Title>
        <p className="mt-3 text-base leading-relaxed text-charbon/80">{product.description}</p>
        <div className="mt-4">
          <PricePair product={product} align="start" size="lg" />
        </div>

        {product.ingredients.length > 0 ? (
          <div className="mt-5">
            <h3 className="text-xs font-bold tracking-[0.16em] uppercase">Dans l'assiette</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {product.ingredients.map((item) => (
                <li key={item} className="rounded-full bg-sable px-3 py-1 text-sm">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {product.allergens.length > 0 ? (
          <p className="mt-4 text-sm">
            <span className="font-semibold">Allergènes : </span>
            {product.allergens.join(", ")}
          </p>
        ) : null}

        {product.options.map((group) => (
          <fieldset key={group.id} className="mt-6">
            <legend className="text-xs font-bold tracking-[0.16em] uppercase">{group.name}</legend>
            <div className="mt-3 grid gap-2">
              {group.choices.map((choice) => {
                const checked = options.some((option) => option.groupId === group.id && option.choiceId === choice.id);
                return (
                  <label
                    key={choice.id}
                    className={`flex min-h-11 cursor-pointer items-center justify-between border-2 px-4 py-3 text-sm ${checked ? "border-ink bg-ink text-paper" : "border-ink bg-paper"}`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={group.id}
                        value={choice.id}
                        checked={checked}
                        onChange={() =>
                          setOptions((current) => [
                            ...current.filter((option) => option.groupId !== group.id),
                            { groupId: group.id, choiceId: choice.id },
                          ])
                        }
                      />
                      {choice.name}
                    </span>
                    <span>{choice.priceDelta > 0 ? `+ ${formatPrice(choice.priceDelta)}` : "Inclus"}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="mt-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] uppercase">Quantité</p>
            <div className="mt-2 inline-flex items-center rounded-full border border-sable">
              <button
                type="button"
                className="min-h-11 min-w-11 rounded-full"
                aria-label="Diminuer la quantité"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              >
                −
              </button>
              <span key={quantity} className="qty-pop min-w-8 text-center font-semibold">
                {quantity}
              </span>
              <button
                type="button"
                className="min-h-11 min-w-11 rounded-full"
                aria-label="Augmenter la quantité"
                onClick={() => setQuantity((value) => value + 1)}
              >
                +
              </button>
            </div>
          </div>
          <p className="text-right">
            <span className="block text-xs font-bold tracking-[0.16em] uppercase">
              {fulfillment === "surplace" && product.priceOnsite != null
                ? "Total sur place"
                : fulfillment === "emporter" && product.pricePickup != null
                  ? "Total à emporter"
                  : "Total livraison"}
            </span>
            <span className="font-display text-2xl font-bold">{formatPrice(total)}</span>
          </p>
        </div>

        <Button
          className="mt-6 w-full"
          disabled={missing}
          onClick={() => {
            addItem(product.id, quantity, options);
            onAdded?.();
            navigate("/panier");
          }}
        >
          Ajouter au panier
        </Button>
      </div>
    </div>
  );
}

export function ProductModal() {
  const { productId, closeProduct } = useProductSheet();
  const product = productId ? getProduct(productId) : undefined;
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!product) return;
    // La modale garde le focus en son sein puis le rend à l’élément précédent.
    const previous = document.activeElement as HTMLElement | null;
    const root = dialogRef.current;
    const getItems = () =>
      root?.querySelectorAll<HTMLElement>("button, a, input, textarea, select, [tabindex]:not([tabindex='-1'])");
    getItems()?.[0]?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeProduct();
      if (event.key !== "Tab" || !root) return;
      const items = [...(getItems() ?? [])];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [product, closeProduct]);

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charbon/70 p-0 sm:items-center sm:p-6">
      <button className="absolute inset-0 cursor-default" aria-label="Fermer la fiche" onClick={closeProduct} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative max-h-[92svh] w-full max-w-5xl overflow-y-auto border-t-4 border-ink bg-paper p-4 shadow-[8px_8px_0_var(--color-ink)] sm:border-4 sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <p id={titleId} className="sr-only">
            {product.name}
          </p>
          <Link to={`/carte/${product.id}`} className="text-sm font-semibold underline" onClick={closeProduct}>
            Ouvrir la fiche
          </Link>
          <button type="button" className="min-h-11 rounded-full px-4 text-sm font-semibold" onClick={closeProduct}>
            Fermer
          </button>
        </div>
        <ProductDetail key={product.id} product={product} onAdded={closeProduct} />
      </div>
    </div>
  );
}
