// Libellés clients pour le moyen de paiement et son état.
import type { VueFacture } from "./calculCommande";

const marques: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

export function nomMarqueCarte(marque: string | undefined | null) {
  if (!marque) return "Carte bancaire";
  return marques[marque.toLowerCase()] ?? marque;
}

export function texteReglement(facture: Pick<VueFacture, "payee" | "reglement" | "fulfillment" | "carte">) {
  if (facture.payee && facture.reglement === "en_ligne") {
    if (facture.carte?.derniers4) {
      return `Payée par carte ${nomMarqueCarte(facture.carte.marque)} ·••• ${facture.carte.derniers4}`;
    }
    return "Payée par carte bancaire";
  }
  if (facture.payee) return "Payée";
  if (facture.reglement === "especes" && facture.fulfillment === "livraison") return "À régler en espèces à la livraison";
  if (facture.reglement === "especes") return "À régler en espèces au restaurant";
  if (facture.reglement === "en_ligne") return "Paiement par carte en attente";
  return "Paiement en attente";
}
