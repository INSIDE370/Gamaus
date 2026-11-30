import { restaurant } from "../donnees/restaurant";
import { useCart } from "../hooks/usePanier";
import { LienCommandeDelicity } from "./LienCommandeDelicity";

const modes = [
  {
    title: "En livraison",
    text: "Tu choisis ton restaurant GAMAUS, puis tu commandes la livraison sur Delicity.",
    icon: "🛵",
    circle: "bg-sun",
    kind: "delicity" as const,
  },
  {
    title: "Sur place",
    text: "Une table, le feu de bois, les sauces. Tu règles au restaurant.",
    href: restaurant.mapsDirections,
    icon: "🔥",
    circle: "bg-fire",
    kind: "maps" as const,
  },
  {
    title: "Click & collect",
    text: "",
    icon: "🛍️",
    circle: "bg-sky",
    kind: "delicity" as const,
  },
];

export function OrderCTA() {
  const { remiseCollect } = useCart();
  const pourcent = Math.round(remiseCollect * 100);

  return (
    <ul className="grid gap-9 lg:grid-cols-3 lg:gap-6">
      {modes.map((mode) => {
        const collect = mode.title === "Click & collect";
        const corps = (
          <>
            <span
              aria-hidden="true"
              className={`grid h-[68px] w-[68px] place-content-center rounded-full border-[3px] border-ink text-[32px] ${mode.circle}`}
            >
              {mode.icon}
            </span>
            <h3 className="font-display text-[38px] leading-none font-normal uppercase">{mode.title}</h3>
            <p className="text-base">
              {collect
                ? remiseCollect > 0
                  ? `Tu choisis ton restaurant, tu commandes sur Delicity (−${pourcent} % selon l’offre), tu récupères au créneau.`
                  : "Tu choisis ton restaurant GAMAUS, tu commandes sur Delicity, tu récupères sur place."
                : mode.text}
            </p>
            <span className="mt-auto flex items-center justify-between border-t-[3px] border-ink pt-3.5 font-display text-xl uppercase">
              Choisir <span className="transition group-hover:translate-x-1">→</span>
            </span>
          </>
        );

        const carte =
          "group flex h-full min-h-0 flex-col gap-3.5 border-4 border-ink bg-paper px-7 pt-[30px] pb-7 text-ink shadow-[8px_8px_0_var(--color-ink)] transition duration-200 hover:-translate-x-[3px] hover:-translate-y-[3px] hover:-rotate-[0.6deg] lg:min-h-[320px]";

        return (
          <li key={mode.title} className="relative">
            {collect && remiseCollect > 0 ? (
              <span className="absolute -top-[22px] right-[18px] z-10 rotate-6 border-[3px] border-ink bg-fire px-3.5 py-1.5 font-display text-[30px] leading-none text-paper">
                −{pourcent} %
              </span>
            ) : null}
            {mode.kind === "maps" ? (
              <a href={mode.href} target="_blank" rel="noopener noreferrer" className={carte}>
                {corps}
              </a>
            ) : (
              <a href="/restaurants#commander" className={carte}>
                {corps}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Raccourci exposé pour les pages qui veulent les deux CTAs Delicity. */
export function BoutonsCommandeDelicity(props: { className?: string; variant?: "primary" | "safran" | "sun" | "vert" | "ghost" }) {
  return <LienCommandeDelicity presentation="boutons" className={props.className} variant={props.variant ?? "safran"} />;
}
