/** Sélection éditoriale des offres mises en avant sur la page d’accueil. */
import { Link } from "react-router-dom";
import { useCatalogue } from "../hooks/useCarte";
import { dishImage } from "../donnees/visuels";
import type { Product } from "../modeles";
import { formatPrice } from "../outils/prix";

const offerIds = ["couscous", "yassa", "thieb-poulet", "mafe", "bucket-family"];

function prixCarte(product: Product) {
  return product.pricePickup ?? product.price;
}

function Prices({ product }: { product: Product }) {
  return (
    <div className="mt-auto">
      <span className={`inline-flex border-2 border-ink bg-sun px-3 py-1.5 leading-none text-ink`}>
        <b className="prix-serre font-display text-2xl font-normal whitespace-nowrap">{formatPrice(prixCarte(product))}</b>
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Link
          to={`/carte/${lead.id}`}
          className="group relative flex flex-col overflow-hidden border-4 border-ink bg-ink text-paper shadow-[8px_8px_0_#140d08] transition hover:-translate-x-[3px] hover:-translate-y-[3px] md:col-span-2 md:flex-row"
        >
          <span className="font-display absolute top-4 -left-1.5 z-2 border-[3px] border-ink bg-fire px-3.5 py-1.5 text-base tracking-[0.05em] text-paper uppercase">
            Le best-seller
          </span>
          <img
            src={dishImage(lead)}
            alt={lead.name}
            className="aspect-[4/3] h-auto w-full shrink-0 self-center object-cover md:w-[56%]"
          />
          <div className="flex flex-1 flex-col justify-center gap-2.5 p-5 md:px-6 md:py-8">
            <h3 className="font-display text-[clamp(2rem,3.5vw,3.25rem)] leading-none font-normal text-sun uppercase">
              {lead.name}
            </h3>
            <p className="text-[15px] leading-snug text-paper/90">{lead.description}</p>
            <span className="mt-1 inline-flex w-fit border-2 border-ink bg-sun px-3 py-1.5 leading-none text-ink">
              <b className="prix-serre font-display text-2xl font-normal whitespace-nowrap">{formatPrice(prixCarte(lead))}</b>
            </span>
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
            <div className="relative min-h-36 flex-1 overflow-hidden border-b-4 border-ink">
              <img
                src={dishImage(bucket)}
                alt={bucket.name}
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </div>
            <span className="font-display absolute top-4 -left-1.5 z-2 border-[3px] border-ink bg-leaf px-3.5 py-1.5 text-base tracking-[0.05em] text-paper uppercase">
              À partager
            </span>
            <div className="flex flex-col gap-3 p-5">
              <h3 className="font-display text-[clamp(1.75rem,3vw,2.4rem)] leading-none font-normal uppercase">
                {bucket.name}
              </h3>
              <p className="text-[15px] font-semibold">{bucket.description}</p>
              <span className="inline-flex w-fit border-2 border-ink bg-paper px-3 py-1.5 leading-none">
                <b className="prix-serre font-display text-2xl font-normal whitespace-nowrap">{formatPrice(prixCarte(bucket))}</b>
              </span>
            </div>
          </Link>
        ) : null}
      </div>
    </section>
  );
}
