// Notifications locales liées aux changements de statut des commandes.
import type { StatutCommande, VueFacture } from "./calculCommande";
import { estFacture, lireHistorique, memoriserFacture } from "./historique";

const CLE = "gamaus-suivi-notifs";
const EVENEMENT = "gamaus-suivi-notifs";
const FIN = new Set<StatutCommande>(["remise", "annulee"]);

export type AlerteSuivi = {
  id: string;
  cle: string;
  numero: string;
  statut: StatutCommande;
  le: string;
  lu: boolean;
};

type Stock = {
  vus: Record<string, StatutCommande>;
  alertes: AlerteSuivi[];
};

function vide(): Stock {
  return { vus: {}, alertes: [] };
}

function lireStock(): Stock {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return vide();
    const corps = JSON.parse(brut) as Partial<Stock>;
    return {
      vus: corps.vus && typeof corps.vus === "object" ? (corps.vus as Record<string, StatutCommande>) : {},
      alertes: Array.isArray(corps.alertes) ? corps.alertes.filter((item) => item && typeof item.cle === "string" && typeof item.statut === "string") : [],
    };
  } catch {
    return vide();
  }
}

function ecrireStock(stock: Stock) {
  localStorage.setItem(CLE, JSON.stringify({ ...stock, alertes: stock.alertes.slice(0, 40) }));
  window.dispatchEvent(new Event(EVENEMENT));
}

export function lireAlertesSuivi() {
  return lireStock().alertes;
}

export function compterAlertesNonLues() {
  return lireStock().alertes.filter((item) => !item.lu).length;
}

export function marquerAlertesLues(cle?: string) {
  const stock = lireStock();
  const alertes = stock.alertes.map((item) => (cle && item.cle !== cle ? item : { ...item, lu: true }));
  ecrireStock({ ...stock, alertes });
}

export function noterChangementSuivi(facture: VueFacture) {
  if (!facture.statut) return;
  const stock = lireStock();
  const precedent = stock.vus[facture.cle];
  stock.vus[facture.cle] = facture.statut;
  if (!precedent || precedent === facture.statut) {
    ecrireStock(stock);
    return;
  }
  const alerte: AlerteSuivi = {
    id: `${facture.cle}-${facture.statut}-${Date.now()}`,
    cle: facture.cle,
    numero: facture.numero,
    statut: facture.statut,
    le: new Date().toISOString(),
    lu: false,
  };
  ecrireStock({ ...stock, alertes: [alerte, ...stock.alertes.filter((item) => !(item.cle === facture.cle && item.statut === facture.statut && !item.lu))] });
}

export function commandesASuivre() {
  return lireHistorique().filter((facture) => facture.statut && !FIN.has(facture.statut)).slice(0, 8);
}

export async function rafraichirSuivis() {
  // Seules les commandes récentes sont interrogées pour limiter les appels réseau.
  const cibles = lireHistorique().slice(0, 12);
  await Promise.all(
    cibles.map(async (facture) => {
      try {
        const reponse = await fetch(`/api/facture/${encodeURIComponent(facture.cle)}`, { cache: "no-store" });
        const corps = (await reponse.json()) as VueFacture & { message?: string };
        if (!reponse.ok || !estFacture(corps)) return;
        noterChangementSuivi(corps);
        if (corps.statut !== facture.statut) memoriserFacture(corps);
      } catch {
        // ignore
      }
    }),
  );
}

export function suivreAlertesSuivi(mettreAJour: () => void) {
  const rappel = () => mettreAJour();
  window.addEventListener(EVENEMENT, rappel);
  window.addEventListener("storage", rappel);
  return () => {
    window.removeEventListener(EVENEMENT, rappel);
    window.removeEventListener("storage", rappel);
  };
}
