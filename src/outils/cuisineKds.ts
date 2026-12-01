import { categories } from "../donnees/categories";
import { getProduct } from "../donnees/plats";
import type { CommandeEnregistree, LigneEnregistree, ModeReception, StatutCommande } from "./calculCommande";

// Helpers de l'écran cuisine : classement par poste, urgence et prochaine action.
// Ils restent sans effet de bord, hormis la sauvegarde locale des seuils d'alerte.
export type PrioriteKds = "normal" | "attention" | "urgent";
export type ColonneKds = "a_preparer" | "en_preparation" | "pretes" | "en_livraison" | "terminees";
export type PosteKds = "grillades" | "fritures" | "accompagnements" | "boissons" | "desserts";

export type SeuilsKds = {
  attentionMin: number;
  urgentMin: number;
};

export const seuilsKdsParDefaut: SeuilsKds = { attentionMin: 8, urgentMin: 15 };

export const libellesColonnes: Record<ColonneKds, string> = {
  a_preparer: "À préparer",
  en_preparation: "En préparation",
  pretes: "Prêtes",
  en_livraison: "En livraison",
  terminees: "Terminées",
};

export const libellesPostes: Record<PosteKds, string> = {
  grillades: "Grillades",
  fritures: "Fritures",
  accompagnements: "Accompagnements",
  boissons: "Boissons",
  desserts: "Desserts",
};

const categorieVersPoste: Record<string, PosteKds> = {
  poulet: "grillades",
  plats: "grillades",
  specialites: "grillades",
  menus: "grillades",
  entrees: "fritures",
  accompagnements: "accompagnements",
  boissons: "boissons",
  desserts: "desserts",
};

const cleSeuils = "gamaus-kds-seuils";

export function lireSeuilsKds(): SeuilsKds {
  try {
    const brut = localStorage.getItem(cleSeuils);
    if (!brut) return seuilsKdsParDefaut;
    const lu = JSON.parse(brut) as Partial<SeuilsKds>;
    const attentionMin = Number(lu.attentionMin);
    const urgentMin = Number(lu.urgentMin);
    if (!Number.isFinite(attentionMin) || !Number.isFinite(urgentMin) || attentionMin < 1 || urgentMin <= attentionMin) {
      return seuilsKdsParDefaut;
    }
    return { attentionMin: Math.round(attentionMin), urgentMin: Math.round(urgentMin) };
  } catch {
    return seuilsKdsParDefaut;
  }
}

export function ecrireSeuilsKds(seuils: SeuilsKds) {
  localStorage.setItem(cleSeuils, JSON.stringify(seuils));
}

export function minutesEcoulees(iso: string, maintenant = Date.now()) {
  const debut = new Date(iso).getTime();
  if (Number.isNaN(debut)) return 0;
  return Math.max(0, Math.floor((maintenant - debut) / 60000));
}

export function prioriteCommande(commande: CommandeEnregistree, seuils: SeuilsKds, maintenant = Date.now()): PrioriteKds {
  if (commande.statut === "remise" || commande.statut === "annulee") return "normal";
  const minutes = minutesEcoulees(commande.creeLe, maintenant);
  if (minutes >= seuils.urgentMin) return "urgent";
  if (minutes >= seuils.attentionMin) return "attention";
  return "normal";
}

export function libellePriorite(priorite: PrioriteKds) {
  if (priorite === "urgent") return "Urgent";
  if (priorite === "attention") return "Attention";
  return "Normal";
}

export function colonneDe(statut: StatutCommande): ColonneKds | null {
  if (statut === "recue") return "a_preparer";
  if (statut === "en_preparation") return "en_preparation";
  if (statut === "prete") return "pretes";
  if (statut === "en_livraison") return "en_livraison";
  if (statut === "remise" || statut === "annulee") return "terminees";
  return null;
}

export function posteDeLigne(ligne: LigneEnregistree): PosteKds {
  const produit = getProduct(ligne.productId);
  if (produit && categorieVersPoste[produit.category]) return categorieVersPoste[produit.category];
  return "grillades";
}

export function postesDeCommande(commande: CommandeEnregistree): PosteKds[] {
  const vus = new Set<PosteKds>();
  for (const ligne of commande.lines) vus.add(posteDeLigne(ligne));
  return [...vus];
}

export function commandeTouchePoste(commande: CommandeEnregistree, poste: PosteKds | "tous") {
  if (poste === "tous") return true;
  return commande.lines.some((ligne) => posteDeLigne(ligne) === poste);
}

export function lignesPourPoste(commande: CommandeEnregistree, poste: PosteKds | "tous") {
  if (poste === "tous") return commande.lines;
  return commande.lines.filter((ligne) => posteDeLigne(ligne) === poste);
}

export function nomCategorieLigne(ligne: LigneEnregistree) {
  const produit = getProduct(ligne.productId);
  if (!produit) return null;
  return categories.find((item) => item.id === produit.category)?.name ?? produit.category;
}

export function allergenesLigne(ligne: LigneEnregistree) {
  const produit = getProduct(ligne.productId);
  if (!produit || produit.allergens.length === 0) return [];
  return produit.allergens;
}

export function chronometre(iso: string, maintenant = Date.now()) {
  const debut = new Date(iso).getTime();
  if (Number.isNaN(debut)) return "—";
  const total = Math.max(0, Math.floor((maintenant - debut) / 1000));
  const minutes = Math.floor(total / 60);
  const secondes = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secondes).padStart(2, "0")}`;
}

export function heureCourte(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function dureePreparationMinutes(commande: CommandeEnregistree) {
  const historique = commande.historique ?? [];
  const debut = historique.find((item) => item.statut === "en_preparation")?.le ?? commande.creeLe;
  const fin = historique.find((item) => item.statut === "prete")?.le;
  if (!fin) return null;
  const a = new Date(debut).getTime();
  const b = new Date(fin).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return Math.round((b - a) / 60000);
}

export function tempsMoyenPreparation(commandes: CommandeEnregistree[]) {
  const durees = commandes.flatMap((commande) => {
    const duree = dureePreparationMinutes(commande);
    return duree == null ? [] : [duree];
  });
  if (durees.length === 0) return null;
  return Math.round(durees.reduce((somme, valeur) => somme + valeur, 0) / durees.length);
}

export function actionPrincipale(commande: CommandeEnregistree): { statut: StatutCommande; label: string } | null {
  if (commande.statut === "recue") return { statut: "en_preparation", label: "Accepter" };
  if (commande.statut === "en_preparation") return { statut: "prete", label: "Prête" };
  if (commande.statut === "prete" && commande.fulfillment === "livraison") return { statut: "en_livraison", label: "En livraison" };
  if (commande.statut === "prete") return { statut: "remise", label: "Remise" };
  if (commande.statut === "en_livraison") return { statut: "remise", label: "Remise" };
  return null;
}

export function triKds(a: CommandeEnregistree, b: CommandeEnregistree, seuils: SeuilsKds, maintenant = Date.now()) {
  const pa = prioriteCommande(a, seuils, maintenant);
  const pb = prioriteCommande(b, seuils, maintenant);
  const rang = { urgent: 0, attention: 1, normal: 2 } as const;
  if (rang[pa] !== rang[pb]) return rang[pa] - rang[pb];
  return new Date(a.creeLe).getTime() - new Date(b.creeLe).getTime();
}

export function correspondRecherche(commande: CommandeEnregistree, q: string) {
  const texte = q.trim().toLowerCase();
  if (!texte) return true;
  return (
    commande.numero.toLowerCase().includes(texte) ||
    commande.nom.toLowerCase().includes(texte) ||
    commande.telephone.replace(/\s/g, "").includes(texte.replace(/\s/g, ""))
  );
}

export function correspondMode(commande: CommandeEnregistree, mode: ModeReception | "tous") {
  return mode === "tous" || commande.fulfillment === mode;
}

export const postesKds = Object.keys(libellesPostes) as PosteKds[];
export const colonnesActives: ColonneKds[] = ["a_preparer", "en_preparation", "pretes", "en_livraison"];
