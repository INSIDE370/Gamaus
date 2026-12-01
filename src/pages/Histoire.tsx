// Page éditoriale consacrée à l’histoire, aux valeurs et aux adresses de GAMAUS.
import { restaurant } from "../donnees/restaurant";
import { Button } from "../composants/Bouton";
import { usePageMeta } from "../outils/referencement";

const chapters = [
  {
    id: "origine",
    kicker: "Origine",
    title: "Du Maroc au Sénégal.",
    text: "Yassa, thiéb, mafé, alloco, pastels. Chaque plat porte une tradition, servie sans folklore.",
  },
  {
    id: "fondateurs",
    kicker: "Les fondateurs",
    title: "La maison, pas une biographie.",
    text: "La cuisine se raconte : généreuse, moderne, accessible. À Aulnay-sous-Bois et à Drancy.",
  },
  {
    id: "valeurs",
    kicker: "Nos valeurs",
    title: "Fait maison, au charbon.",
    text: "Ingrédients frais, sauces de la maison, poulet cuit au charbon de bois.",
  },
  {
    id: "vision",
    kicker: "Vision",
    title: "Une table contemporaine.",
    text: "Deux adresses. Tu manges sur place, tu récupères, ou on te livre.",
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
          src="/images/afrique/tenues.jpg"
          alt="Trois femmes en boubous et bijoux d'or"
          className="story-drift absolute inset-0 h-full w-full object-cover object-[center_18%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-charbon/80 via-charbon/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-charbon/55 via-transparent to-transparent" />
        <div className="relative mx-auto flex min-h-[70vh] max-w-7xl flex-col justify-end px-4 pt-28 pb-12 md:px-8 md:pb-16">
          <p className="text-xs font-bold tracking-[0.18em] text-safran uppercase">La marque</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[0.9] font-bold tracking-tight sm:text-7xl">
            Notre histoire
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivoire/85">{restaurant.story}</p>
        </div>
      </section>

      <section className="border-t border-charbon/10">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 pt-8 pb-10 md:grid-cols-2 md:gap-12 md:px-8 md:pt-10 md:pb-14">
          <div className="overflow-hidden rounded-[1.4rem] bg-white">
            <img
              src="/images/afrique/carte.jpg"
              alt="Carte de l'Afrique en tissu wax"
              className="story-drift aspect-[4/5] w-full object-contain"
            />
          </div>
          <ol className="space-y-10">
            {chapters.map((chapter, index) => (
              <li id={chapter.id} key={chapter.id} className="scroll-mt-24">
                <p className="text-[11px] font-bold tracking-[0.16em] text-terre uppercase">
                  0{index + 1} — {chapter.kicker}
                </p>
                <h2 className="mt-3 font-display text-4xl leading-[0.95] font-bold tracking-tight md:text-5xl">{chapter.title}</h2>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-charbon/75">{chapter.text}</p>
              </li>
            ))}
          </ol>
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
