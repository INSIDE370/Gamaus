// Page éditoriale consacrée à l’histoire, aux valeurs et aux adresses de GAMAUS.
import type { ReactNode } from "react";
import { restaurant } from "../donnees/restaurant";
import { Button } from "../composants/Bouton";
import { usePageMeta } from "../outils/referencement";

// Petites icônes de la page (trait fin, couleur héritée du parent).
const icone = (chemin: ReactNode, classe = "h-7 w-7") => (
  <svg viewBox="0 0 24 24" className={classe} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {chemin}
  </svg>
);

const iconesChapitres: Record<string, ReactNode> = {
  origine: <img src="/images/carte-afrique.png" alt="" aria-hidden="true" width={512} height={512} className="h-9 w-9 object-contain" />,
  fondateurs: icone(
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="16" cy="9" r="2.5" />
      <path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
      <path d="M14.5 14.8c2.4-.2 4.2 1 5 3.2" />
    </>,
  ),
  valeurs: icone(
    <>
      <path d="M5 19c0-8 4-13 14-14-.5 10-5 14-13 14z" />
      <path d="M5 19l8-8" />
    </>,
  ),
  vision: icone(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />),
};

// Icônes des 4 accroches sous la photo.
const iconesAccroches = [
  icone(<path d="M5 19c0-8 4-13 14-14-.5 10-5 14-13 14z" />, "h-5 w-5"),
  icone(<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z" />, "h-5 w-5"),
  icone(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />, "h-5 w-5"),
  icone(
    <>
      <circle cx="9" cy="8" r="3" />
      <circle cx="16" cy="9" r="2.5" />
      <path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5" />
    </>,
    "h-5 w-5",
  ),
];

const accroches = ["Ingrédients sélectionnés", "Recettes authentiques", "Fait maison avec passion", "Un moment de partage"];

// Les identifiants restent liés aux ancres de la page d'accueil (#origine, #fondateurs, #valeurs, #vision).
const chapters = [
  {
    id: "origine",
    kicker: "Nos racines",
    title: "Des cultures qui se rencontrent, des saveurs qui rassemblent.",
    text: "Du Maroc au Sénégal, notre cuisine s'inspire de traditions riches et de recettes emblématiques. Yassa, thiéb, mafé, alloco, pastels… Des saveurs généreuses, des recettes de caractère et une même envie : faire voyager les papilles à chaque bouchée.",
  },
  {
    id: "fondateurs",
    kicker: "Notre histoire",
    title: "Une maison construite autour du goût et du partage.",
    text: "GAMAUS, c'est avant tout une passion pour la cuisine et le plaisir de recevoir. Nous avons imaginé un lieu où authenticité et modernité se rencontrent, où chacun peut retrouver le goût des bonnes choses dans une ambiance chaleureuse et accessible.",
  },
  {
    id: "valeurs",
    kicker: "Nos engagements",
    title: "Le goût du vrai, la passion du fait maison.",
    text: "Nous accordons une attention particulière à chaque préparation : des ingrédients soigneusement sélectionnés, des sauces préparées par nos soins et des cuissons maîtrisées. Notre poulet grillé au charbon de bois révèle toute la richesse de nos saveurs.",
  },
  {
    id: "vision",
    kicker: "Notre vision",
    title: "Plus qu'un repas, un moment à partager.",
    text: "Nous voulons faire de GAMAUS une adresse incontournable pour les amoureux de cuisine généreuse et métissée. À Aulnay-sous-Bois comme à Drancy, nous vous accueillons autour d'une même promesse : bien manger, selon vos envies, sur place, à emporter ou en livraison.",
  },
];

export function StoryPage() {
  usePageMeta(
    "Notre histoire | GAMAUS, cuisine africaine à Aulnay-sous-Bois et Drancy",
    "Qui est GAMAUS, d'où vient la cuisine, pourquoi le yassa, le mafé, le thiéb et le poulet braisé. Deux restaurants, une table contemporaine.",
    "/notre-histoire",
  );

  return (
    <article>
      <section className="relative isolate min-h-[78vh] overflow-hidden bg-charbon text-ivoire">
        <img
          src="/images/afrique/histoire-hero.jpg"
          alt="Trois femmes en boubous et bijoux d'or"
          className="absolute inset-0 h-full w-full object-cover object-[center_18%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-charbon/80 via-charbon/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-charbon/45 via-transparent to-transparent" />
        <p className="font-hand accroche-couleurs absolute top-28 right-6 z-10 hidden max-w-[12rem] rotate-6 text-right text-3xl leading-tight md:block lg:right-24 lg:text-4xl">
          Plus qu&apos;un repas, une culture à partager.
        </p>
        <div className="relative mx-auto flex min-h-[70vh] max-w-7xl flex-col justify-end px-4 pt-28 pb-24 md:px-8 md:pb-36">
          <p className="text-xs font-bold tracking-[0.18em] text-safran uppercase">La marque</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[0.95] font-bold tracking-[0.1em] sm:text-7xl">
            Notre histoire
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivoire/85">{restaurant.story}</p>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-charbon/10 bg-paper">
        {/* Motif africain très léger (environ 12 % d'opacité). */}
        <img
          src="/images/pagne-rond.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 top-1/2 h-[140%] w-auto max-w-none -translate-y-1/2 opacity-[0.12]"
        />

        <div className="relative mx-auto grid max-w-7xl items-stretch gap-10 px-4 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12 md:px-8 md:py-16">
          {/* Gauche : plats signatures GAMAUS avec accroches. */}
          <div className="md:sticky md:top-28 md:self-start">
          <figure className="relative aspect-[3/4] overflow-hidden rounded-[1.4rem] bg-charbon shadow-carte">
            <img
              src="/images/plats-signature.jpg"
              alt="Riz rouge, poulet braisé et plantains dorés servis sur une assiette GAMAUS"
              className="absolute inset-0 h-full w-full object-cover object-center"
              width={768}
              height={1024}
              decoding="async"
            />
          </figure>
          {/* Accroches sous la photo, hors de l'image pour ne pas masquer le texte intégré à la photo. */}
          <ul className="mt-6 grid grid-cols-2 gap-4 text-center text-xs font-semibold text-ink sm:grid-cols-4">
            {accroches.map((texte, index) => (
              <li key={texte} className="flex flex-col items-center gap-2">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-charbon text-sun">{iconesAccroches[index]}</span>
                <span className="leading-snug">{texte}</span>
              </li>
            ))}
          </ul>
          <p className="font-hand mt-10 text-3xl text-fire md:text-4xl">GAMAUS, les saveurs de l&apos;Afrique à partager.</p>
          </div>

          {/* Droite : les 4 blocs de texte, reliés par un petit trait orange. */}
          <div className="relative flex flex-col justify-center">
            <ol className="space-y-2">
              {chapters.map((chapter, index) => (
                <li key={chapter.id} id={chapter.id} className="scroll-mt-24">
                  {index > 0 ? <span aria-hidden="true" className="my-6 ml-[4.5rem] block h-0.5 w-12 rounded bg-fire" /> : null}
                  <div className="flex gap-5">
                    <span
                      className={`grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white/80 shadow-sm ${index === 2 ? "text-leaf" : "text-fire"}`}
                    >
                      {iconesChapitres[chapter.id]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold tracking-[0.16em] text-leaf uppercase">
                        0{index + 1} — {chapter.kicker}
                      </p>
                      <h2 className="mt-2 font-display text-3xl leading-[1] font-bold tracking-[0.06em] uppercase md:text-4xl">{chapter.title}</h2>
                      <p className="mt-3 text-[15px] leading-relaxed text-charbon/75">{chapter.text}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-charbon text-ivoire">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 md:flex-row md:items-center md:px-8">
          <div>
            <h2 className="font-display text-3xl font-bold">Passe à table.</h2>
            <p className="mt-2 max-w-md text-sm text-ivoire/75">Aulnay-sous-Bois ou Drancy. Puis la carte.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button href="/restaurants" variant="safran">
              Nos restaurants
            </Button>
            <Button href="/carte" variant="ghost" className="text-ivoire">
              Notre carte
            </Button>
          </div>
        </div>
      </section>
    </article>
  );
}
