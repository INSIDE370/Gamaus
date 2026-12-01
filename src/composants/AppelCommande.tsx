/** Présente les différents modes de commande et leurs avantages. */
import { restaurant } from "../donnees/restaurant";
import { useCart } from "../hooks/usePanier";

const modes = [
  {
    title: "En livraison",
    text: "Tu indiques ton adresse, tu commandes, tu paies en ligne. Le restaurant prépare, puis la course part.",
    href: "/carte?service=livraison",
    icon: "🛵",
    circle: "bg-sun",
  },
  {
    title: "Sur place",
    text: "Une table, le feu de bois, les sauces. Tu règles au restaurant.",
    href: restaurant.mapsDirections,
    icon: "🔥",
    circle: "bg-fire",
  },
  {
    title: "Click & collect",
    text: "",
    href: "/carte?service=emporter",
    icon: "🛍️",
    circle: "bg-sky",
  },
];

export function OrderCTA() {
  const { remiseCollect } = useCart();
  const pourcent = Math.round(remiseCollect * 100);

  return (
    <ul className="grid gap-9 lg:grid-cols-3 lg:gap-6">
      {modes.map((mode) => {
        const externe = mode.href.startsWith("http");
        const collect = mode.title === "Click & collect";
        return (
          <li key={mode.title} className="relative">
            {collect && remiseCollect > 0 ? (
              <span className="absolute -top-[22px] right-[18px] z-10 rotate-6 border-[3px] border-ink bg-fire px-3.5 py-1.5 font-display text-[30px] leading-none text-paper">
                −{pourcent} %
              </span>
            ) : null}
            <a
              href={mode.href}
              {...(externe ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group flex h-full min-h-0 flex-col gap-3.5 border-4 border-ink bg-paper px-7 pt-[30px] pb-7 text-ink shadow-[8px_8px_0_var(--color-ink)] transition duration-200 hover:-translate-x-[3px] hover:-translate-y-[3px] hover:-rotate-[0.6deg] lg:min-h-[320px]"
            >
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
                    ? `Tu choisis tes plats, tu paies en ligne (−${pourcent} %), tu viens récupérer au créneau choisi.`
                    : "Tu choisis tes plats, tu paies, tu viens récupérer au créneau choisi."
                  : mode.text}
              </p>
              <span className="mt-auto flex items-center justify-between border-t-[3px] border-ink pt-3.5 font-display text-xl uppercase">
                Choisir <span className="transition group-hover:translate-x-1">→</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
