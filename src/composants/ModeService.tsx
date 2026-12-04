/** Sélecteur du mode de réception qui pilote tarifs et étapes de commande. */
import type { ReactNode } from "react";
import { accepteSurPlace } from "../donnees/lieux";
import { useCart, type Fulfillment } from "../hooks/usePanier";

const icone = (chemin: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {chemin}
  </svg>
);

const iconesMode: Record<Fulfillment, ReactNode> = {
  livraison: icone(
    <>
      <path d="M3 7h11v9H3z" />
      <path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>,
  ),
  emporter: icone(
    <>
      <path d="M6 8h12l-1 12H7z" />
      <path d="M9 8a3 3 0 0 1 6 0" />
    </>,
  ),
  surplace: icone(
    <>
      <path d="M5 3v6a2 2 0 0 0 4 0V3" />
      <path d="M7 3v18" />
      <path d="M17 21V3c-2 1.5-3 4-3 7s1 3 3 3" />
    </>,
  ),
};

const iconeCoche = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const iconeFleche = (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

const modes: { id: Fulfillment; label: string; detail: (remise: number) => string }[] = [
  { id: "livraison", label: "Livraison", detail: () => "Chez toi · en ligne ou en espèces" },
  { id: "emporter", label: "Click & collect", detail: (remise) => (remise > 0 ? `Retrait · créneau · −${Math.round(remise * 100)} %` : "Retrait au restaurant · créneau") },
  { id: "surplace", label: "Sur place", detail: () => "Tu manges au restaurant" },
];

export function ServiceMode({ principaux = false, maquette = false }: { principaux?: boolean; maquette?: boolean }) {
  const { fulfillment, setFulfillment, remiseCollect, restaurantId } = useCart();
  // Le sur place n'apparaît que pour Aulnay-sous-Bois.
  const surPlace = accepteSurPlace(restaurantId);
  const liste = modes.filter((mode) => mode.id !== "surplace" || (surPlace && !principaux));

  if (maquette) {
    return (
      <div className={`grid gap-3 ${liste.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`} role="group" aria-label="Mode de commande">
        {liste.map((mode) => {
          const selected = fulfillment === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              aria-pressed={selected}
              className={`flex items-center gap-4 rounded-2xl border-2 px-4 py-4 text-left transition ${
                selected ? "border-fire bg-white shadow-carte" : "border-transparent bg-white/60 hover:bg-white"
              }`}
              onClick={() => setFulfillment(mode.id)}
            >
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${selected ? "bg-fire text-paper" : "bg-paper-2 text-leaf"}`}>
                {iconesMode[mode.id]}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl tracking-wide uppercase">{mode.label}</span>
                <span className="block text-xs font-semibold text-ink/60">{mode.detail(remiseCollect)}</span>
              </span>
              <span className={`shrink-0 ${selected ? "text-fire" : "text-ink/40"}`}>{selected ? iconeCoche : iconeFleche}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 gap-2 border-4 border-ink bg-paper p-2 shadow-[8px_8px_0_#140d08] ${liste.length === 2 ? "min-[420px]:grid-cols-2" : "min-[420px]:grid-cols-3"}`}
      role="group"
      aria-label="Mode de commande"
    >
      {liste.map((mode) => {
        const selected = fulfillment === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            aria-pressed={selected}
            className={`min-h-14 border-2 border-ink px-3 py-2 text-left transition ${selected ? "bg-sun text-ink" : "bg-paper text-ink hover:bg-paper-2"}`}
            onClick={() => setFulfillment(mode.id)}
          >
            <span className="block font-display text-lg tracking-wide uppercase">{mode.label}</span>
            <span className={`block text-xs font-semibold ${selected ? "text-ink/80" : "text-ink/60"}`}>{mode.detail(remiseCollect)}</span>
          </button>
        );
      })}
    </div>
  );
}
