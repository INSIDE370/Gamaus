// Suivi et facture client : actualise la commande jusqu’à sa remise ou son annulation.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "../composants/Bouton";
import { RecapFacture } from "../composants/RecapFacture";
import { SuiviCommande } from "../composants/SuiviCommande";
import type { VueFacture } from "../outils/calculCommande";
import { memoriserFacture } from "../outils/historique";
import { marquerAlertesLues, noterChangementSuivi } from "../outils/notificationsSuivi";
import { telechargerFacture } from "../outils/pdfFacture";
import { usePageMeta } from "../outils/referencement";

const FIN = new Set(["remise", "annulee"]);

export function InvoicePage() {
  const { cle = "" } = useParams();
  const [facture, setFacture] = useState<VueFacture | null>(null);
  const [message, setMessage] = useState("Chargement du suivi…");

  usePageMeta("Suivi de commande | GAMAUS", "Suivi de ta commande GAMAUS.", `/suivi/${cle}`);

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.append(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    let ignore = false;
    let actif = true;

    // Le suivi est rafraîchi tant que la commande n’a pas atteint un état final.
    async function charger() {
      try {
        const reponse = await fetch(`/api/facture/${encodeURIComponent(cle)}`, { cache: "no-store" });
        const corps = (await reponse.json()) as VueFacture & { message?: string };
        if (ignore) return;
        if (!reponse.ok || !corps.numero) {
          setFacture(null);
          setMessage(corps.message ?? "Cette commande est introuvable.");
          actif = false;
          return;
        }
        setFacture(corps);
        // La dernière version reçue alimente aussi l’historique et les alertes locales.
        memoriserFacture(corps);
        noterChangementSuivi(corps);
        marquerAlertesLues(corps.cle);
        if (corps.statut && FIN.has(corps.statut)) actif = false;
      } catch {
        if (!ignore) {
          setFacture(null);
          setMessage("Le suivi n'a pas pu être ouvert.");
          actif = false;
        }
      }
    }

    void charger();
    const timer = window.setInterval(() => {
      if (actif) void charger();
    }, 8000);

    return () => {
      ignore = true;
      window.clearInterval(timer);
    };
  }, [cle]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <p className="font-display text-xs tracking-[0.16em] text-fire uppercase sm:text-sm">Commande</p>
      <h1 className="mt-1.5 font-display text-3xl font-extrabold sm:text-4xl">
        {facture?.statut === "annulee" ? "Commande annulée" : facture ? "Suivi de ta commande" : "Récapitulatif"}
      </h1>
      <div className="mt-5">
        {facture ? (
          <div className="grid items-start gap-4 md:grid-cols-2 md:gap-5">
            <SuiviCommande facture={facture} compact />
            <RecapFacture facture={facture} compact />
          </div>
        ) : (
          <p className="border-2 border-ink bg-sun px-4 py-3 font-semibold">{message}</p>
        )}
      </div>
      <div className="no-print mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="button" variant="sun" disabled={!facture} onClick={() => facture && telechargerFacture(facture)}>
          Télécharger le PDF
        </Button>
        <Link to="/carte" className="inline-flex min-h-11 items-center font-semibold underline">
          Retour à la carte
        </Link>
      </div>
    </div>
  );
}
