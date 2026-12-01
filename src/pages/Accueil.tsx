// Page d’accueil : présente l’univers GAMAUS et guide vers la carte et la commande.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getProduct } from "../donnees/plats";
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { dishImage } from "../donnees/visuels";
import { useCart } from "../hooks/usePanier";
import { useProductSheet } from "../hooks/useFichePlat";
import { resumeHoraires } from "../outils/horaires";
import { formatPrice } from "../outils/prix";
import { GuestReviews } from "../composants/AvisInvites";
import { Hero } from "../composants/Accroche";
import { JsonLd } from "../composants/DonneesStructurees";
import { Moments } from "../composants/Reseaux";
import { Offers } from "../composants/Offres";
import { OrderCTA } from "../composants/AppelCommande";
import { RestaurantCards } from "./Restaurants";
import { usePageMeta } from "../outils/referencement";

const wrap = "mx-auto w-full max-w-[1312px] px-4";
const secPad = "py-20 md:py-28";

const promises = [
  {
    title: "Braisé au charbon",
    text: "Le poulet cuit à la flamme, avec les sauces de la maison.",
  },
  {
    title: "Généreux, par nature",
    text: "Yassa, thiéb, mafé, alloco. Des assiettes faites pour être partagées.",
  },
  {
    title: "Sur place, à emporter ou en livraison",
    text: "Tu manges au restaurant, tu récupères, ou on te livre.",
  },
];

const pillarStyles = [
  { panel: "bg-ink text-paper", number: "text-fire" },
  { panel: "bg-sun text-ink", number: "text-ink" },
  { panel: "bg-leaf text-paper", number: "text-sun" },
];

const storyBeats = [
  { kicker: "Origine", title: "Du Maroc au Sénégal.", href: "/notre-histoire#origine" },
  { kicker: "Les fondateurs", title: "La maison.", href: "/notre-histoire#fondateurs" },
  { kicker: "Nos valeurs", title: "Au charbon.", href: "/notre-histoire#valeurs" },
  { kicker: "Vision", title: "Deux adresses.", href: "/notre-histoire#vision" },
];

const collage = [
  { src: "/images/collage/style.jpg", alt: "Portrait en tenue wax", caption: "le style", className: "left-0 top-0 h-[58%] w-[52%] -rotate-5" },
  { src: "/images/collage/bananes.jpg", alt: "Régime de bananes plantain", caption: "le plantain", className: "right-[2%] top-[4%] h-[52%] w-[44%] rotate-4" },
  { src: "/images/collage/paniers.jpg", alt: "Paniers tressés", caption: "le marché", className: "bottom-0 left-[10%] h-[44%] w-[40%] rotate-3" },
  { src: "/images/collage/carte.jpg", alt: "Carte de l'Afrique tenue à plusieurs mains", caption: "le continent", className: "right-0 bottom-[2%] h-[46%] w-[46%] -rotate-3" },
];

type Filter = "all" | "plat" | "side";

const specialties: { id: string; name: string; kind: Exclude<Filter, "all"> }[] = [
  { id: "yassa", name: "Yassa", kind: "plat" },
  { id: "mafe", name: "Mafé", kind: "plat" },
  { id: "thieb-poulet", name: "Thiéb", kind: "plat" },
  { id: "alloco", name: "Alloco", kind: "side" },
  { id: "poulet-entier", name: "Poulet braisé", kind: "plat" },
  { id: "pastel-thon", name: "Pastels", kind: "side" },
];

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "plat", label: "Plats" },
  { id: "side", label: "À grignoter" },
];

function specialtyDetail(id: string) {
  const product = getProduct(id);
  if (!product) return null;
  return {
    product,
    image: dishImage(product),
    place: product.pricePickup ?? product.price,
    delivery: product.pricePickup != null && product.price !== product.pricePickup ? product.price : null,
  };
}

function Dish({ id, name, kind }: { id: string; name: string; kind: "plat" | "side" }) {
  const navigate = useNavigate();
  const { openProduct } = useProductSheet();
  const { addItem } = useCart();
  const [ajoute, setAjoute] = useState(false);
  const detail = specialtyDetail(id);

  useEffect(() => {
    if (!ajoute) return;
    const timer = window.setTimeout(() => setAjoute(false), 1400);
    return () => window.clearTimeout(timer);
  }, [ajoute]);

  if (!detail) return null;
  const { product, image, place, delivery } = detail;
  const aOptions = product.options.length > 0;

  function ajouter() {
    if (aOptions) {
      openProduct(product.id);
      return;
    }
    addItem(product.id, 1, []);
    setAjoute(true);
    navigate("/panier");
  }

  return (
    <li className="group relative overflow-hidden rounded-[18px] border-2 border-paper/20 bg-[#22170f] transition duration-300 hover:-translate-y-1.5 hover:border-sun">
      <Link to={`/carte/${id}`} className="block" aria-label={`Voir ${name}`}>
        <span className="relative block aspect-square overflow-hidden">
          <img
            src={image}
            alt={name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.08] group-hover:rotate-1"
          />
        </span>
      </Link>
      <div
        className={`absolute top-3.5 right-3.5 grid h-[92px] w-[92px] rotate-[10deg] place-content-center rounded-full border-[3px] border-ink text-center font-display text-[26px] leading-none transition duration-300 group-hover:-rotate-[8deg] group-hover:scale-105 ${
          kind === "side" ? "bg-fire text-paper" : "bg-sun text-ink"
        }`}
      >
        <span>{formatPrice(place)}</span>
        <small className="font-sans text-[9px] font-extrabold tracking-[0.12em] uppercase">
          {delivery != null ? "Sur place" : "Livraison"}
        </small>
      </div>
      <div className="px-5 pt-5 pb-6">
        <h3 className="font-display text-4xl leading-none font-normal uppercase">
          <Link to={`/carte/${id}`}>{name}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 min-h-[4.5em] text-[15px] leading-normal text-paper/80">{product.description}</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-[11px] font-extrabold tracking-[0.16em] text-paper/60 uppercase">
            {aOptions ? "Options au choix" : delivery != null ? `Livraison ${formatPrice(delivery)}` : "Prêt à commander"}
          </span>
          <button
            type="button"
            onClick={ajouter}
            aria-label={aOptions ? `Choisir ${product.name}` : `Ajouter ${product.name} au panier`}
            className={`grid h-11 w-11 cursor-pointer place-content-center rounded-full border-2 border-paper text-2xl font-extrabold text-paper transition hover:scale-110 ${
              ajoute ? "bg-leaf" : "bg-fire"
            }`}
          >
            {ajoute ? "✓" : "+"}
          </button>
        </div>
      </div>
    </li>
  );
}

function Ticker() {
  const { remiseCollect } = useCart();
  const items = [
    "Braisé au charbon",
    ...spots.map((spot) => `${spot.city.split("-")[0]} ${resumeHoraires(spot.hours).replace(/^.*, /, "")}`),
    "Lun → Sam",
    ...(remiseCollect > 0 ? [`−${Math.round(remiseCollect * 100)} % en click & collect`] : []),
    "Du Maroc au Sénégal",
  ];
  const content = (
    <span>
      {items.map((item) => (
        <span key={item}>
          {item} <i>✺</i>
        </span>
      ))}
    </span>
  );
  return (
    <div className="ticker" aria-hidden="true">
      <div className="track">
        {content}
        {content}
      </div>
    </div>
  );
}

const marqueeWords = ["Poulet braisé", "Yassa", "Thiéb", "Mafé", "Alloco", "Pastels"];

export function HomePage() {
  const [filter, setFilter] = useState<Filter>("all");

  usePageMeta(
    "GAMAUS | Restaurant africain à Aulnay-sous-Bois et Drancy",
    "Cuisine africaine à Aulnay-sous-Bois et à Drancy. Poulet braisé, yassa, thiéb, mafé. Sur place, à emporter ou en livraison.",
    "/",
  );

  return (
    <>
      <JsonLd />
      <Ticker />
      <Hero />

      <div className="marquee" aria-hidden="true">
        <div className="track">
          {[...marqueeWords, ...marqueeWords].map((word, index) => (
            <span key={`${word}-${index}`}>{word}</span>
          ))}
        </div>
      </div>

      <div id="offres" className="scroll-mt-24">
        <Offers />
      </div>

      <section className={`${wrap} pb-20 md:pb-28`} aria-label="Nos promesses">
        <ul className="grid border-4 border-ink lg:grid-cols-3">
          {promises.map((item, index) => {
            const style = pillarStyles[index] ?? pillarStyles[0];
            return (
              <li
                key={item.title}
                className={`relative flex min-h-0 flex-col gap-3.5 overflow-hidden px-8 pt-9 pb-10 lg:min-h-[300px] ${style.panel} ${
                  index > 0 ? "border-t-4 border-ink lg:border-t-0 lg:border-l-4" : ""
                }`}
              >
                <span className={`font-display text-[110px] leading-[0.8] ${style.number}`}>0{index + 1}</span>
                <h3 className="mt-auto font-display text-[34px] leading-[0.95] font-normal uppercase">{item.title}</h3>
                <p className="max-w-[30ch] text-base">{item.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="wax" aria-hidden="true" />

      <section id="specialites" className={`scroll-mt-24 bg-ink text-paper ${secPad}`}>
        <div className={wrap}>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-sun!">La carte</p>
              <h2 className="big-title">
                Les <em className="text-sun!">incontournables</em>
              </h2>
            </div>
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Filtrer la carte">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="chip border-paper text-paper"
                  aria-pressed={filter === item.id}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-[26px]">
            {specialties
              .filter((item) => filter === "all" || item.kind === filter)
              .map((item) => (
                <Dish key={item.id} {...item} />
              ))}
          </ul>
          <div className="mt-14 flex justify-center">
            <Link to="/carte" className="btn sun">
              Voir toute la carte →
            </Link>
          </div>
        </div>
      </section>

      <section id="composer" className="scroll-mt-24 overflow-hidden border-y-4 border-ink bg-sun">
        <div className={`${wrap} grid items-center gap-5 py-14 lg:grid-cols-[auto_1fr_auto] lg:gap-10`}>
          <p
            aria-hidden="true"
            className="font-display text-[clamp(70px,10vw,150px)] leading-[0.8] text-fire uppercase [-webkit-text-stroke:3px_var(--color-ink)]"
          >
            À toi
            <br />
            de jouer
          </p>
          <div>
            <p className="eyebrow text-ink!">À composer</p>
            <h2 className="font-display text-[clamp(34px,4vw,52px)] leading-[0.95] font-normal uppercase">Créer mon repas</h2>
            <p className="mt-2 font-semibold">Poulet entier ou menu kids. Le reste de la carte se commande tel quel.</p>
          </div>
          <Link to="/carte" className="btn justify-self-start">
            Créer mon repas →
          </Link>
        </div>
      </section>

      <section id="univers" className={`scroll-mt-24 ${secPad}`}>
        <div className={wrap}>
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-[70px]">
            <div>
              <p className="eyebrow">Notre histoire</p>
              <h2 className="big-title">
                Plus qu'un <em>repas.</em>
              </h2>
              <p className="mt-6 max-w-[40ch] text-xl font-semibold">{restaurant.story}</p>
              <span className="mt-6 inline-block -rotate-3 font-hand text-[34px] text-fire">— du Maroc au Sénégal ✺</span>
            </div>
            <div className="relative h-[420px] md:h-[540px]">
              {collage.map((photo) => (
                <figure
                  key={photo.src}
                  className={`absolute border-4 border-ink bg-paper p-2 pb-[34px] shadow-[6px_6px_0_var(--color-ink)] transition duration-300 hover:z-10 hover:rotate-0 hover:scale-105 ${photo.className}`}
                >
                  <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
                  <figcaption className="absolute right-0 bottom-1 left-0 text-center font-hand text-xl">{photo.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <ul className="mt-16 grid border-t-4 border-ink sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
            {storyBeats.map((beat) => (
              <li key={beat.kicker} className="border-b-2 border-dashed border-ink/15 last:border-b-0 lg:border-r-2 lg:border-b-0 lg:last:border-r-0">
                <Link to={beat.href} className="block px-5 pt-6 pb-8 transition hover:bg-paper-2">
                  <small className="text-xs font-extrabold tracking-[0.2em] text-fire uppercase">{beat.kicker}</small>
                  <h3 className="mt-2 font-display text-[34px] leading-none font-normal uppercase">{beat.title}</h3>
                  <span className="mt-3.5 inline-block border-b-2 border-ink text-sm font-bold">Lire →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="wax alt" aria-hidden="true" />

      <section id="commander" className={`scroll-mt-24 overflow-hidden bg-leaf text-paper ${secPad}`}>
        <div className={wrap}>
          <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-sun!">Commander</p>
              <h2 className="big-title">
                Commande
                <br />
                <em className="text-sun!">comme tu veux.</em>
              </h2>
            </div>
            <p className="max-w-[28ch] font-semibold">En livraison, sur place ou en click &amp; collect.</p>
          </div>
          <OrderCTA />
        </div>
      </section>

      <div className="marquee green" aria-hidden="true">
        <div className="track">
          {[0, 1, 2, 3].flatMap((round) =>
            ["Aulnay-sous-Bois", "Drancy"].map((word) => <span key={`${round}-${word}`}>{word}</span>),
          )}
        </div>
      </div>

      <section id="restaurants" className={`scroll-mt-24 ${secPad}`}>
        <div className={wrap}>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">Nos restaurants</p>
              <h2 className="big-title">
                Deux <em>adresses.</em>
              </h2>
            </div>
            <p className="max-w-[32ch] font-semibold">La même cuisine, deux salles. Tu choisis la table la plus proche.</p>
          </div>
          <RestaurantCards />
        </div>
      </section>

      <GuestReviews />
      <Moments />

      <HomeMobileBar />
    </>
  );
}

function HomeMobileBar() {
  const { count } = useCart();
  if (count > 0) return null;
  return (
    <div className="mbar no-print">
      <a href="#specialites" className="btn sun">
        La carte
      </a>
      <Link to="/carte" className="btn">
        Commander
      </Link>
    </div>
  );
}
