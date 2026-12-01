/** Sélection éditoriale des offres mises en avant sur la page d’accueil. */
import { Link } from "react-router-dom";
import { useCatalogue } from "../hooks/useCarte";
import { dishImage } from "../donnees/visuels";
import type { Product } from "../modeles";
import { formatPrice } from "../outils/prix";

const offerIds = ["poulet-entier", "yassa", "thieb-poulet", "mafe", "bucket-family"];

function Prices({ product, onDark = false }: { product: Product; onDark?: boolean }) {
  return (
    <div className="mt-auto flex flex-wrap gap-2">
      {product.pricePickup != null ? (
        <span className="inline-flex flex-col border-2 border-ink bg-sun px-3 py-1.5 leading-tight text-ink">
          <small className="text-[10px] font-extrabold tracking-[0.14em] uppercase opacity-70">Sur place</small>
          <b className="font-display text-2xl font-normal">{formatPrice(product.pricePickup)}</b>
        </span>
      ) : null}
      <span
        className={`inline-flex flex-col border-2 px-3 py-1.5 leading-tight ${
          onDark ? "border-paper text-paper" : "border-ink text-ink bg-paper"
        }`}
      >
        <small className="text-[10px] font-extrabold tracking-[0.14em] uppercase opacity-70">Livraison</small>
        <b className="font-display text-2xl font-normal">{formatPrice(product.price)}</b>
      </span>
    </div>
  );
}

export function Offers() {
  const { produits } = useCatalogue();
  const offers = offerIds.flatMap((id) => {
    const product = produits.find((item) => item.id === id);
    return product ? [product] : [];
  });
  const [lead, yassa, thieb, mafe, bucket] = offers;
  if (!lead) return null;

  const secondaires = [yassa, thieb, mafe].filter(Boolean) as Product[];

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-10 md:px-8 md:py-14">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="eyebrow">Offres exclusives</div>
          <h2 className="big-title">
            Les <em>deals</em>
            <br />
            de la maison
          </h2>
        </div>
        <Link to="/carte" className="btn ghost sm">
          Toute la carte →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
        <Link
          to={`/carte/${lead.id}`}
          className="group relative flex flex-col overflow-hidden border-4 border-ink bg-ink text-paper shadow-[8px_8px_0_#140d08] transition hover:-translate-x-[3px] hover:-translate-y-[3px] md:col-span-2 lg:col-span-1 lg:row-span-2"
        >
          <span className="font-display absolute top-4 -left-1.5 z-2 border-[3px] border-ink bg-fire px-3.5 py-1.5 text-base tracking-[0.05em] text-paper uppercase">
            Le best-seller
          </span>
          <div className="aspect-[4/3] overflow-hidden border-b-4 border-ink bg-paper-2 lg:aspect-auto lg:min-h-0 lg:flex-1">
            <img
              src={dishImage(lead)}
              alt={lead.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </div>
          <div className="flex flex-col gap-2.5 p-5">
            <h3 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] leading-none font-normal text-sun uppercase">
              {lead.name}
            </h3>
            <p className="text-[15px] leading-snug text-paper/90">{lead.description}</p>
            <Prices product={lead} onDark />
          </div>
        </Link>

        {secondaires.map((product) => (
          <Link
            key={product.id}
            to={`/carte/${product.id}`}
            className="group relative flex flex-col overflow-hidden border-4 border-ink bg-paper shadow-[8px_8px_0_#140d08] transition hover:-translate-x-[3px] hover:-translate-y-[3px]"
          >
            <div className="aspect-[4/3] overflow-hidden border-b-4 border-ink bg-paper-2">
              <img
                src={dishImage(product)}
                alt={product.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2.5 p-5">
              <h3 className="font-display text-[28px] leading-none font-normal uppercase md:text-[30px]">{product.name}</h3>
              <Prices product={product} />
            </div>
          </Link>
        ))}

        {bucket ? (
          <Link
            to={`/carte/${bucket.id}`}
            className="group relative flex min-h-[220px] flex-col overflow-hidden border-4 border-ink bg-sun shadow-[8px_8px_0_#140d08] transition hover:-translate-x-[3px] hover:-translate-y-[3px] lg:min-h-0"
          >
            <span className="font-display absolute top-4 -left-1.5 z-2 border-[3px] border-ink bg-leaf px-3.5 py-1.5 text-base tracking-[0.05em] text-paper uppercase">
              À partager
            </span>
            <div className="flex flex-1 flex-col justify-center gap-3 p-6 pt-14">
              <h3 className="font-display text-[clamp(2.25rem,4vw,3.25rem)] leading-none font-normal uppercase">
                {bucket.name}
              </h3>
              <p className="text-[15px] font-semibold">Pour toute la tribu.</p>
              <div className="mt-auto pt-2">
                <span className="inline-flex flex-col border-2 border-ink bg-paper px-3 py-1.5 leading-tight">
                  <small className="text-[10px] font-extrabold tracking-[0.14em] uppercase opacity-70">Livraison</small>
                  <b className="font-display text-2xl font-normal">{formatPrice(bucket.price)}</b>
                </span>
              </div>
            </div>
          </Link>
        ) : null}
      </div>
    </section>
  );
}
