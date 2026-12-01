/** Frise d’avancement d’une commande, adaptée au mode de réception choisi. */
import type { ModeReception, StatutCommande, VueFacture } from "../outils/calculCommande";

const libelles: Record<StatutCommande, string> = {
  en_attente_paiement: "Paiement en attente",
  recue: "Commande reçue",
  en_preparation: "En préparation",
  prete: "Prête",
  en_livraison: "En livraison",
  remise: "Remise",
  annulee: "Annulée",
};

const details: Record<StatutCommande, string> = {
  en_attente_paiement: "Finalise le paiement pour lancer la cuisine.",
  recue: "Le restaurant a bien pris ta commande.",
  en_preparation: "Les plats sont en cuisine.",
  prete: "C’est prêt. Tu peux venir récupérer ou attendre le livreur.",
  en_livraison: "Le livreur est en route.",
  remise: "Commande terminée. Bon appétit.",
  annulee: "Cette commande a été annulée.",
};

function etapesPour(mode: ModeReception): StatutCommande[] {
  if (mode === "livraison") return ["recue", "en_preparation", "prete", "en_livraison", "remise"];
  return ["recue", "en_preparation", "prete", "remise"];
}

function indexStatut(etapes: StatutCommande[], statut: StatutCommande) {
  if (statut === "en_attente_paiement") return -1;
  if (statut === "annulee") return -2;
  const index = etapes.indexOf(statut);
  return index >= 0 ? index : 0;
}

export function libelleSuivi(statut: StatutCommande | undefined) {
  if (!statut) return "En cours";
  return libelles[statut] ?? statut;
}

export function SuiviCommande({ facture, compact = false }: { facture: VueFacture; compact?: boolean }) {
  const statut = facture.statut ?? (facture.payee || facture.reglement === "especes" ? "recue" : "en_attente_paiement");
  const etapes = etapesPour(facture.fulfillment);
  const actuel = indexStatut(etapes, statut);
  const annulee = statut === "annulee";
  const attente = statut === "en_attente_paiement";

  return (
    <section className={`h-full border-4 border-ink bg-paper shadow-[8px_8px_0_#140d08] ${compact ? "p-4 sm:p-5" : "p-5 sm:p-6"}`} aria-live="polite">
      <p className="font-display text-xs tracking-[0.16em] text-fire uppercase sm:text-sm">Suivi de commande</p>
      <h2 className={`mt-1.5 font-display font-normal uppercase ${compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`}>{libelleSuivi(statut)}</h2>
      <p className={`mt-1.5 leading-relaxed text-ink/70 ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>{details[statut]}</p>
      <p className={`mt-1 font-semibold ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>{facture.numero}</p>

      {annulee || attente ? (
        <p className={`mt-4 border-2 border-ink px-3 py-2.5 text-sm font-semibold ${annulee ? "bg-fire/15 text-fire" : "bg-sun"}`}>
          {details[statut]}
        </p>
      ) : (
        <ol className={compact ? "mt-4" : "mt-6"}>
          {etapes.map((etape, index) => {
            const fait = index < actuel;
            const courant = index === actuel;
            return (
              <li key={etape} className={`relative flex gap-2.5 ${compact ? "pb-3.5" : "pb-5"} last:pb-0`}>
                {index < etapes.length - 1 ? (
                  <span
                    aria-hidden
                    className={`absolute left-[0.65rem] w-0.5 ${compact ? "top-6 h-[calc(100%-0.85rem)]" : "top-7 h-[calc(100%-1.1rem)]"} ${fait || courant ? "bg-leaf" : "bg-ink/15"}`}
                  />
                ) : null}
                <span
                  className={`relative z-[1] mt-0.5 flex shrink-0 items-center justify-center rounded-full font-bold ${
                    compact ? "h-5 w-5 text-[10px]" : "h-6 w-6 text-[11px]"
                  } ${fait || courant ? "bg-leaf text-paper" : "bg-ink/10 text-ink/45"}`}
                  aria-current={courant ? "step" : undefined}
                >
                  {fait ? "✓" : index + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className={`font-semibold ${compact ? "text-xs sm:text-sm" : "text-sm"} ${courant ? "text-ink" : fait ? "text-ink/80" : "text-ink/45"}`}>
                    {libelles[etape]}
                  </p>
                  {courant ? <p className="mt-0.5 text-[11px] text-ink/60">Étape en cours</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
