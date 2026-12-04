/** Galerie éditoriale autour des cultures, gestes et savoir-faire africains. */
import { Button } from "./Bouton";

const frames = [
  {
    src: "/images/afrique/tenues.jpg",
    alt: "Trois femmes en boubous, headwraps et bijoux d'or devant une porte",
    label: "Les tenues",
    position: "object-[center_20%]",
  },
  {
    src: "/images/afrique/visages.jpg",
    alt: "Portraits superposés à des paysages et des scènes de vie",
    label: "Les visages",
    position: "object-[center_15%]",
  },
  {
    src: "/images/afrique/portrait.jpg",
    alt: "Portrait avec headwrap, or et motif géométrique jaune",
    label: "Le style",
    position: "object-[center_12%]",
  },
  {
    src: "/images/afrique/rue.jpg",
    alt: "Scène urbaine colorée autour d'un tuk-tuk",
    label: "La rue",
    position: "object-center",
  },
  {
    src: "/images/afrique/carte.jpg",
    alt: "Carte de l'Afrique composée de tissus wax",
    label: "Le continent",
    position: "object-center",
  },
  {
    src: "/images/afrique/paniers.jpg",
    alt: "Trois paniers tressés aux motifs orange, vert et crème",
    label: "Les paniers",
    position: "object-center",
  },
  {
    src: "/images/afrique/couture.jpg",
    alt: "Portrait peint, machine à coudre et tissus colorés",
    label: "Le savoir-faire",
    position: "object-[center_20%]",
  },
  {
    src: "/images/afrique/pilon.jpg",
    alt: "Femmes pilant le grain au mortier, dans un champ",
    label: "Les gestes",
    position: "object-[center_35%]",
  },
  {
    src: "/images/afrique/djembe.jpg",
    alt: "Djembé en bois, cordes noires et liseré rouge",
    label: "Le rythme",
    position: "object-[center_30%]",
  },
];

function Card({
  src,
  alt,
  label,
  position,
  className,
}: {
  src: string;
  alt: string;
  label: string;
  position: string;
  className: string;
}) {
  return (
    <figure className={`group relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${position}`}
      />
      <figcaption className="absolute top-3 left-3 rounded-full bg-ivoire/92 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-charbon uppercase">
        {label}
      </figcaption>
    </figure>
  );
}

export function Afrique() {
  const [lead, second, ...rest] = frames;

  return (
    <section id="afrique" className="scroll-mt-24 overflow-x-clip py-8 md:py-12" aria-labelledby="afrique-titre">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 md:px-8">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-terre uppercase">L'Afrique</p>
          <h2 id="afrique-titre" className="mt-3 max-w-3xl font-display text-5xl leading-[0.92] font-bold tracking-[0.08em] md:text-6xl">
            À table,
            <span className="block text-terracotta">ensemble.</span>
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-charbon/70">
            Du Maroc au Sénégal. Des étoffes, des visages, et une cuisine faite pour être partagée.
          </p>
        </div>
        <Button href="/notre-histoire">Notre histoire</Button>
      </div>

      <ul className="mt-8 flex w-full snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
        {frames.map((frame) => (
          <li key={frame.src} className="w-[82vw] shrink-0 snap-center">
            <Card {...frame} className="aspect-[4/5] rounded-[1.6rem]" />
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-6 hidden max-w-7xl gap-3 px-8 md:grid md:grid-cols-12">
        <Card {...lead} className="col-span-7 h-[38rem] rounded-[1.4rem]" />
        <Card {...second} className="col-span-5 h-[38rem] rounded-[1.4rem]" />
      </div>
      <div className="mt-3 hidden overflow-hidden md:block">
        <ul className="afrique-marquee flex w-max gap-3 px-3">
          {[...rest, ...rest].map((frame, index) => (
            <li key={`${frame.src}-${index}`} className="w-56 shrink-0">
              <Card {...frame} className="aspect-[3/4] rounded-[1.2rem]" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
