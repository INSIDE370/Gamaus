// Retour de paiement Stripe : vérifie la session, mémorise la facture et gère l’annulation.
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "../composants/Bouton";
import { RecapFacture } from "../composants/RecapFacture";
import { SuiviCommande } from "../composants/SuiviCommande";
import { useCart } from "../hooks/usePanier";
import type { VueFacture } from "../outils/calculCommande";
import { estFacture, memoriserFacture } from "../outils/historique";
import { noterChangementSuivi } from "../outils/notificationsSuivi";
import { telechargerFacture } from "../outils/pdfFacture";
import { usePageMeta } from "../outils/referencement";

type Etat = Partial<VueFacture> & { message?: string };

export function PaymentSuccessPage() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id") ?? "";
  const { clear } = useCart();
  const [etat, setEtat] = useState<Etat | null>(null);
  const [erreur, setErreur] = useState("");

  usePageMeta("Paiement | GAMAUS", "Résultat du paiement en ligne GAMAUS.", "/paiement/succes");

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.append(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (!sessionId) {
      setErreur("Ce lien de paiement est incomplet.");
      return;
    }
    // Stripe reste la source de vérité : le panier n’est vidé qu’après confirmation du paiement.
    void (async () => {
      try {
        const reponse = await fetch(`/api/paiement/etat?session_id=${encodeURIComponent(sessionId)}`, { cache: "no-store" });
        const corps = (await reponse.json()) as Etat;
        if (!reponse.ok) {
          setErreur(corps.message ?? "Le paiement n'a pas pu être vérifié.");
          return;
        }
        setEtat(corps);
        if (estFacture(corps)) {
          memoriserFacture(corps);
          noterChangementSuivi(corps);
        }
        if (corps.payee) clear();
      } catch {
        setErreur("Le paiement n'a pas pu être vérifié.");
      }
    })();
  }, [sessionId, clear]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <p className="font-display text-xs tracking-[0.16em] text-fire uppercase sm:text-sm">Paiement</p>
      <h1 className="mt-1.5 font-display text-3xl font-extrabold sm:text-4xl">{etat?.payee ? "C'est payé." : "Vérification du paiement"}</h1>
      {!etat && !erreur ? <p className="mt-4">Vérification auprès de Stripe…</p> : null}
      {erreur ? <p className="mt-4 border-2 border-ink bg-sun px-4 py-3 font-semibold">{erreur}</p> : null}
      {etat?.numero && etat.cle && etat.lines && etat.fulfillment ? (
        <div className="mt-5 grid items-start gap-4 md:grid-cols-2 md:gap-5">
          <SuiviCommande facture={etat as VueFacture} compact />
          <RecapFacture facture={etat as VueFacture} compact />
        </div>
      ) : null}
      <div className="no-print mt-6 flex flex-col gap-3 sm:flex-row">
        {etat?.cle && etat.payee ? <Button href={`/suivi/${etat.cle}`} variant="sun">Suivre ma commande</Button> : null}
        {etat && estFacture(etat) ? <Button type="button" variant="sun" onClick={() => telechargerFacture(etat)}>Télécharger le PDF</Button> : null}
        {etat && !etat.payee ? <Button href="/commander" variant="sun">Réessayer le paiement</Button> : null}
        <Link to="/carte" className="inline-flex min-h-11 items-center font-semibold underline">Retour à la carte</Link>
      </div>
    </div>
  );
}

export function PaymentCancelPage() {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id") ?? "";
  const [message, setMessage] = useState("Annulation du paiement…");

  usePageMeta("Paiement annulé | GAMAUS", "Le paiement en ligne n'a pas été confirmé.", "/paiement/annulation");

  useEffect(() => {
    if (!sessionId) {
      setMessage("Le paiement a été annulé. La commande n'est pas payée.");
      return;
    }
    // L’annulation informe le serveur afin de garder l’état de la commande cohérent.
    void (async () => {
      try {
        const reponse = await fetch(`/api/paiement/annulation?session_id=${encodeURIComponent(sessionId)}`, { method: "POST", cache: "no-store" });
        const corps = (await reponse.json()) as { message?: string; payee?: boolean };
        setMessage(corps.payee ? "Le paiement était déjà confirmé." : (corps.message ?? "Le paiement a été annulé. La commande n'est pas payée."));
      } catch {
        setMessage("Le paiement a été annulé. La commande n'est pas payée.");
      }
    })();
  }, [sessionId]);

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <p className="font-display text-sm tracking-[0.16em] text-fire uppercase">Paiement</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold">Paiement annulé</h1>
      <p className="mt-4 border-2 border-ink bg-sun px-4 py-3 font-semibold">{message}</p>
      <div className="mt-6">
        <Button href="/commander" variant="sun">Réessayer le paiement</Button>
      </div>
    </div>
  );
}
