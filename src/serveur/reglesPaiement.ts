import type { CartePaiement, CommandeEnregistree, EtatPaiement, StatutCommande } from "../outils/calculCommande";

// Fonctions pures du paiement : elles recoupent les données Stripe avec la commande
// enregistrée et encadrent les changements d'état visibles par la cuisine.
export type SessionObservee = {
  id: string;
  payment_status: string;
  amount_total: number | null;
  currency: string | null;
  cle: string | null;
  carte?: CartePaiement | null;
};

export function centimesDepuisEuros(total: number) {
  if (!Number.isFinite(total) || total < 0.5) return null;
  return Math.round(total * 100);
}

export function sessionCorrespond(session: SessionObservee, commande: Pick<CommandeEnregistree, "cle" | "total">) {
  // Une session n'est valable que si montant, devise, référence et état concordent.
  const centimes = centimesDepuisEuros(commande.total);
  if (centimes == null || session.amount_total !== centimes) return { ok: false as const, raison: "montant" };
  if (session.currency !== "eur") return { ok: false as const, raison: "devise" };
  if (!session.cle || session.cle !== commande.cle) return { ok: false as const, raison: "commande" };
  if (session.payment_status !== "paid") return { ok: false as const, raison: "impaye" };
  return { ok: true as const };
}

export function appliquerConfirmation(commande: CommandeEnregistree, sessionId: string, carte?: CartePaiement | null) {
  const carteConnue = carte ?? commande.carte;
  if (commande.payee && commande.paiement === "paye") {
    if (carteConnue && !commande.carte) {
      return { commande: { ...commande, carte: carteConnue }, deja: true as const, enrichie: true as const };
    }
    return { commande, deja: true as const, enrichie: false as const };
  }
  const confirmee: CommandeEnregistree = {
    ...commande,
    payee: true,
    paiement: "paye",
    statut: commande.statut === "en_attente_paiement" ? "recue" : commande.statut,
    stripeSessionId: sessionId,
    stripeSessionUrl: undefined,
    ...(carteConnue ? { carte: carteConnue } : {}),
  };
  return { commande: confirmee, deja: false as const, enrichie: false as const };
}

export function marquerPaiement(commande: CommandeEnregistree, paiement: Extract<EtatPaiement, "echoue" | "annule">) {
  if (commande.payee) return commande;
  return {
    ...commande,
    payee: false,
    paiement,
    statut: "annulee" as StatutCommande,
    stripeSessionUrl: undefined,
  };
}

export function lireEvenement<T>(verifier: () => T) {
  try {
    return { ok: true as const, evenement: verifier() };
  } catch {
    return { ok: false as const, statut: 400, message: "La notification est invalide." };
  }
}

export function statutCuisine(actuelle: CommandeEnregistree, statut: StatutCommande) {
  if (statut === "en_attente_paiement") {
    return { ok: false as const, message: "Ce statut ne se choisit pas ici. Le paiement ne se change pas ici." };
  }
  if (statut === "en_livraison" && actuelle.fulfillment !== "livraison") {
    return { ok: false as const, message: "Ce statut est réservé à la livraison." };
  }
  const paiementActuel = actuelle.paiement ?? "aucun";
  if ((paiementActuel === "en_attente" || actuelle.statut === "en_attente_paiement") && statut !== "annulee") {
    return { ok: false as const, message: "Le paiement n'est pas confirmé." };
  }
  const paiement: EtatPaiement = statut === "annulee" && paiementActuel === "en_attente" ? "annule" : paiementActuel;
  return {
    ok: true as const,
    commande: { ...actuelle, statut, payee: actuelle.payee === true, paiement, creneauConfirme: actuelle.creneauConfirme === true },
  };
}
