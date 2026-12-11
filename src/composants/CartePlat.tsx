/** Carte d’un plat, avec aperçu, tarif courant et ajout rapide au panier. */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { categories } from "../donnees/categories";
import { dishImage } from "../donnees/visuels";
import { useCart } from "../hooks/usePanier";
import { useProductSheet } from "../hooks/useFichePlat";
import type { Product } from "../modeles";
import { formatPrice } from "../outils/prix";

const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? id;

function texteUtile(product: Product) {
  const description = product.description.trim();
  if (!description) return "";
  const calme = (valeur: string) => valeur.toLowerCase().replace(/\.$/, "").replace(/\s+/g, " ").trim();
  if (calme(product.name).includes(calme(description))) return "";
  return description;
}

function pastille(product: Product) {
  if (product.badge) return product.badge;
  if (product.popular) return "Populaire";
  return null;
}

export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const navigate = useNavigate();
  const { openProduct } = useProductSheet();
  const { addItem } = useCart();
  const [ajoute, setAjoute] = useState(false);
  const prix = product.pricePickup ?? product.price;
  const texte = texteUtile(product);
  const badge = pastille(product);
  const aOptions = product.options.length > 0;
  const boisson = product.category === "boissons";

  useEffect(() => {
    if (!ajoute) return;
    const id = window.setTimeout(() => setAjoute(false), 1400);
    return () => window.clearTimeout(id);
  }, [ajoute]);

  function choisir() {
    openProduct(product.id);
  }

  function ajouter() {
    if (aOptions) {
      openProduct(product.id);
      return;
    }
    addItem(product.id, 1, []);
    setAjoute(true);
    navigate("/panier");
  }

  if (compact) {
    return (
      <article className="group flex h-full items-center gap-3 border-2 border-ink bg-paper p-2.5 text-ink shadow-[4px_4px_0_#140d08] transition duration-300 hover:-translate-y-0.5">
        <button type="button" className="shrink-0 cursor-pointer overflow-hidden border-2 border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun" onClick={choisir} aria-label={`Voir ${product.name}`}>
          <img
            src={dishImage(product)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`h-16 w-16 object-cover transition duration-500 group-hover:scale-105 sm:h-20 sm:w-20 ${boisson ? "bg-paper object-contain p-2" : ""}`}
          />
        </button>
        <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={choisir}>
          <h3 className="font-display text-lg leading-tight font-normal uppercase">{product.name}</h3>
          <p className="prix-serre mt-1 font-display text-base font-normal whitespace-nowrap text-fire tabular-nums">{formatPrice(prix)}</p>
        </button>
        <button
          type="button"
          aria-label={aOptions ? `Choisir ${product.name}` : `Ajouter ${product.name}`}
          className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-ink font-display text-xl transition duration-200 ${ajoute ? "bg-leaf text-paper" : "bg-sun text-ink hover:bg-fire hover:text-paper"}`}
          onClick={ajouter}
        >
          {ajoute ? "✓" : "+"}
        </button>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden border-2 border-ink bg-[#22170f] text-paper shadow-[6px_6px_0_#140d08] transition duration-300 hover:-translate-y-1 hover:shadow-[9px_9px_0_#140d08]">
      <button
        type="button"
        className="relative block w-full cursor-pointer overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun"
        onClick={choisir}
        aria-label={`Voir ${product.name}`}
      >
        <div className="relative aspect-[4/5] overflow-hidden border-b-2 border-ink bg-paper-2 sm:aspect-[5/6]">
          <img
            src={dishImage(product)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`h-full w-full transition duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${boisson ? "bg-paper object-contain p-8" : "object-cover"}`}
          />
          {badge ? (
            <span className="absolute top-3 left-3 inline-flex max-w-[calc(100%-5.5rem)] items-center border-2 border-ink bg-sun px-2.5 py-1 font-display text-[11px] tracking-[0.08em] text-ink uppercase sm:text-xs">
              {badge}
            </span>
          ) : null}
          <span className="absolute top-2 right-2 inline-flex h-[5.25rem] w-[5.25rem] rotate-[8deg] items-center justify-center rounded-full border-2 border-ink bg-fire px-1.5 text-center text-paper shadow-[3px_3px_0_#140d08] transition duration-300 group-hover:rotate-[-4deg]">
            <span className="prix-serre font-display text-lg leading-none whitespace-nowrap tabular-nums">{formatPrice(prix)}</span>
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:gap-3 sm:p-4">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold tracking-[0.16em] text-sun uppercase sm:text-[11px]">{categoryName(product.category)}</p>
          <h3 className="mt-1 font-display text-xl leading-[1.05] font-normal tracking-wide uppercase sm:text-2xl md:text-3xl">
            <button type="button" className="cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun" onClick={choisir}>
              {product.name}
            </button>
          </h3>
          {texte ? <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-paper/75 sm:mt-2 sm:text-sm">{texte}</p> : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t-2 border-paper/20 pt-3">
          <div className="min-w-0">
            {aOptions ? <p className="text-[10px] font-extrabold tracking-[0.1em] text-fire uppercase">Options au choix</p> : null}
          </div>

          <button
            type="button"
            onClick={ajouter}
            aria-label={aOptions ? `Choisir ${product.name}` : `Ajouter ${product.name} au panier`}
            className={`inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-ink font-display text-2xl leading-none shadow-[3px_3px_0_#000] transition duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun ${
              ajoute ? "bg-leaf text-paper" : "bg-sun text-ink hover:bg-fire hover:text-paper"
            }`}
          >
            <span aria-hidden="true">{ajoute ? "✓" : "+"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
