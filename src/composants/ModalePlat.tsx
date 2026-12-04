/** Fiche détaillée d’un plat et modale de configuration avant ajout au panier. */
import { useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { categories } from "../donnees/categories";
import { getProduct } from "../donnees/plats";
import { useCart, unitPrice } from "../hooks/usePanier";
import { useProductSheet } from "../hooks/useFichePlat";
import type { OptionGroup, Product, SelectedOption } from "../modeles";
import { dishImage } from "../donnees/visuels";
import { formatPrice } from "../outils/prix";
import { PricePair } from "./PairePrix";
import { Badge } from "./Pastille";
import { Button } from "./Bouton";

// Aucun choix n'est coché au départ : le client choisit lui-même les options obligatoires.

export function ProductDetail({
  product,
  onAdded,
  heading = "h2",
  compact = false,
}: {
  product: Product;
  onAdded?: () => void;
  heading?: "h1" | "h2";
  // Version fenêtre : photo pleine hauteur à gauche, contenu défilant et barre d'achat fixe en bas.
  compact?: boolean;
}) {
  const Title = heading;
  const navigate = useNavigate();
  const { addItem, fulfillment } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [options, setOptions] = useState<SelectedOption[]>([]);
  const [note, setNote] = useState("");
  const tarif = product.pricePickup != null || product.priceOnsite != null ? "surplace" : fulfillment;
  const total = unitPrice(product.id, options, tarif) * quantity;
  const missing = product.options.some((group) => {
    if (!group.required) return false;
    const nombre = options.filter((option) => option.groupId === group.id).length;
    return nombre < (group.max ?? 1);
  });

  function basculer(group: OptionGroup, choiceId: string) {
    setOptions((current) => {
      const dejaChoisi = current.some((option) => option.groupId === group.id && option.choiceId === choiceId);
      if (dejaChoisi) return current.filter((option) => !(option.groupId === group.id && option.choiceId === choiceId));
      const dansGroupe = current.filter((option) => option.groupId === group.id).length;
      if (group.max !== undefined && dansGroupe >= group.max) return current;
      return [...current, { groupId: group.id, choiceId }];
    });
  }

  function ajouter() {
    addItem(product.id, quantity, options, note);
    onAdded?.();
    navigate("/panier");
  }

  const imageClasses = product.category === "boissons" ? "bg-paper object-contain p-6" : "object-cover";

  const libelleTotal = "Total";

  const selecteurQuantite = (
    <div className="inline-flex items-center rounded-full border border-sable">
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
  );

  // Contenu descriptif, identique dans la fenêtre et sur la page du plat.
  const contenu = (
    <>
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

      {product.options.map((group) => {
        const multiple = (group.max ?? 1) > 1;
        const choisis = options.filter((option) => option.groupId === group.id);
        const plein = group.max !== undefined && choisis.length >= group.max;
        return (
          <fieldset key={group.id} className="mt-6">
            <legend className="text-base font-extrabold">
              {group.name}
              {group.required ? <span className="ml-1 text-fire" aria-hidden="true">*</span> : null}
            </legend>
            <p className="mt-1 text-xs text-ink/60">
              {group.required ? "Obligatoire" : "Facultatif"}, {multiple ? `${group.max} choix${group.required ? "" : " max"}` : "1 choix"}
            </p>
            <div className="mt-3 grid gap-2">
              {group.choices.map((choice) => {
                const checked = choisis.some((option) => option.choiceId === choice.id);
                const desactive = multiple && !checked && plein;
                return (
                  <label
                    key={choice.id}
                    className={`flex min-h-11 items-center justify-between border-2 px-4 py-3 text-sm ${
                      desactive ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                    } ${checked ? "border-ink bg-ink text-paper" : "border-ink bg-paper"}`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type={multiple ? "checkbox" : "radio"}
                        name={group.id}
                        value={choice.id}
                        checked={checked}
                        disabled={desactive}
                        onChange={() =>
                          multiple
                            ? basculer(group, choice.id)
                            : setOptions((current) => [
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
        );
      })}

      <div className="mt-6">
        <p className="text-sm font-bold">Instructions spéciales</p>
        <p className="mt-1 text-xs text-ink/60">Si vous avez des allergies alimentaires, contactez le restaurant.</p>
        <textarea
          aria-label="Instructions spéciales"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={200}
          rows={3}
          placeholder="Ex : sans oignons, bien cuit…"
          className="mt-2 w-full resize-none border-2 border-ink bg-white px-3 py-2 text-sm font-normal text-ink outline-none focus:border-fire"
        />
      </div>
    </>
  );

  if (compact) {
    return (
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="relative shrink-0 self-start bg-ink md:w-[42%]">
          <img src={dishImage(product)} alt={product.name} className={`aspect-[4/3] w-full ${imageClasses}`} />
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-14 pb-5 md:px-6">{contenu}</div>
          <div className="flex shrink-0 items-center justify-between gap-3 border-t-2 border-ink/10 px-5 py-4 md:px-6">
            {selecteurQuantite}
            <button
              type="button"
              disabled={missing}
              onClick={ajouter}
              className="min-h-11 flex-1 rounded-full bg-emerald-600 px-5 font-bold text-white shadow-md transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ajouter • {formatPrice(total)}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1.05fr_0.95fr]">
      <div className="self-start overflow-hidden border-4 border-ink bg-ink shadow-[8px_8px_0_var(--color-ink)]">
        <img src={dishImage(product)} alt={product.name} className={`aspect-[4/3] w-full ${imageClasses}`} />
      </div>
      <div>
        {contenu}

        <div className="mt-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] uppercase">Quantité</p>
            <div className="mt-2">{selecteurQuantite}</div>
          </div>
          <p className="text-right">
            <span className="block text-xs font-bold tracking-[0.16em] uppercase">{libelleTotal}</span>
            <span className="prix-serre font-display text-2xl font-bold whitespace-nowrap">{formatPrice(total)}</span>
          </p>
        </div>

        <Button className="mt-6 w-full" disabled={missing} onClick={ajouter}>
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
        className="relative flex h-[92svh] w-full max-w-3xl flex-col overflow-hidden border-t-4 border-ink bg-paper shadow-[8px_8px_0_var(--color-ink)] sm:h-[min(36rem,88svh)] sm:border-4"
      >
        <p id={titleId} className="sr-only">
          {product.name}
        </p>
        <Link
          to={`/carte/${product.id}`}
          className="absolute top-3 left-3 z-10 rounded-full bg-paper/95 px-3 py-1.5 text-sm font-semibold shadow"
          onClick={closeProduct}
        >
          Ouvrir la fiche
        </Link>
        <button
          type="button"
          aria-label="Fermer"
          className="absolute top-3 right-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-paper/95 text-2xl leading-none shadow"
          onClick={closeProduct}
        >
          ×
        </button>
        <ProductDetail key={product.id} product={product} onAdded={closeProduct} compact />
      </div>
    </div>
  );
}
