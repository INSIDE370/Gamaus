/** Sélecteur du mode de réception qui pilote tarifs et étapes de commande. */
import { useCart, type Fulfillment } from "../hooks/usePanier";

const modes: { id: Fulfillment; label: string; detail: (remise: number) => string }[] = [
  { id: "livraison", label: "Livraison", detail: () => "Chez toi · en ligne ou en espèces" },
  { id: "emporter", label: "Click & collect", detail: (remise) => (remise > 0 ? `Retrait · créneau · −${Math.round(remise * 100)} %` : "Retrait au restaurant · créneau") },
  { id: "surplace", label: "Sur place", detail: () => "Tu manges au restaurant" },
];

export function ServiceMode({ principaux = false }: { principaux?: boolean }) {
  const { fulfillment, setFulfillment, remiseCollect } = useCart();
  const liste = principaux ? modes.filter((mode) => mode.id !== "surplace") : modes;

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
