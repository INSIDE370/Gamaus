/** Historique local des commandes, avec accès au suivi et à la facture PDF. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { VueFacture } from "../outils/calculCommande";
import { lireHistorique, suivreHistorique } from "../outils/historique";
import { telechargerFacture } from "../outils/pdfFacture";
import { formatPrice } from "../outils/prix";
import { libelleSuivi } from "./SuiviCommande";

const modes = {
  livraison: "Livraison",
  emporter: "Click & collect",
  surplace: "Sur place",
} as const;

function dateCourte(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function OrderHistory() {
  const [commandes, setCommandes] = useState<VueFacture[]>([]);

  useEffect(() => {
    setCommandes(lireHistorique());
    return suivreHistorique(() => setCommandes(lireHistorique()));
  }, []);

  return (
    <section className="max-h-[28rem] overflow-y-auto rounded-3xl bg-sun p-5 text-ink shadow-carte sm:max-h-[34rem] sm:p-6">
      <h2 className="font-display text-2xl font-bold">Tes commandes</h2>
      {commandes.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-charbon/70">Chaque commande envoyée depuis ce navigateur apparaît ici, avec son suivi et sa facture PDF.</p>
      ) : (
        <ul className="mt-4 divide-y divide-charbon/10">
          {commandes.map((facture) => (
            <li key={facture.cle} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Link to={`/suivi/${facture.cle}`} className="font-display text-lg font-bold underline">
                  {facture.numero}
                </Link>
                <p className="text-sm text-charbon/70">
                  {dateCourte(facture.creeLe)} · {modes[facture.fulfillment]} · {formatPrice(facture.total)}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-terre">{libelleSuivi(facture.statut)}</p>
              </div>
              <div className="flex flex-col gap-1 sm:items-end">
                <Link to={`/suivi/${facture.cle}`} className="min-h-11 inline-flex items-center text-sm font-semibold text-terre underline">
                  Suivre la commande
                </Link>
                <button type="button" className="min-h-11 text-left text-sm font-semibold text-charbon/70 underline sm:text-right" onClick={() => telechargerFacture(facture)}>
                  Télécharger le PDF
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
