// Historique local des commandes consultées sur cet appareil.
import type { VueFacture } from "./calculCommande";

const CLE = "gamaus-historique";
const EVENEMENT = "gamaus-historique";

export function estFacture(valeur: unknown): valeur is VueFacture {
  if (!valeur || typeof valeur !== "object") return false;
  const facture = valeur as VueFacture;
  return typeof facture.cle === "string" && typeof facture.numero === "string" && typeof facture.total === "number" && Array.isArray(facture.lines) && typeof facture.fulfillment === "string";
}

export function lireHistorique() {
  try {
    const brut = localStorage.getItem(CLE);
    const liste = brut ? (JSON.parse(brut) as unknown) : [];
    return Array.isArray(liste) ? liste.filter(estFacture) : [];
  } catch {
    return [];
  }
}

export function memoriserFacture(facture: VueFacture) {
  // La version la plus récente d'une commande remplace l'ancienne.
  const suite = [facture, ...lireHistorique().filter((item) => item.cle !== facture.cle)].slice(0, 40);
  localStorage.setItem(CLE, JSON.stringify(suite));
  window.dispatchEvent(new Event(EVENEMENT));
}

export function suivreHistorique(mettreAJour: () => void) {
  const rappel = () => mettreAJour();
  window.addEventListener(EVENEMENT, rappel);
  window.addEventListener("storage", rappel);
  return () => {
    window.removeEventListener(EVENEMENT, rappel);
    window.removeEventListener("storage", rappel);
  };
}
