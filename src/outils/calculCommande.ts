import { getProduct, products } from "../donnees/plats";
import { jourSemaineFrance, midiFrance } from "./horaires";
import { accepteSurPlace, getSpot, type Spot } from "../donnees/lieux";
import { orderTotals } from "../donnees/fidelite";
import type { Product, SelectedOption } from "../modeles";

// Noyau de la commande : on valide ici tout ce qui vient du panier avant de
// figer les libellés et les prix transmis à la cuisine, au paiement et à la facture.
export type ModeReception = "livraison" | "emporter" | "surplace";

export type Reglement = "en_ligne" | "especes";

export const statutsCommande = ["en_attente_paiement", "recue", "en_preparation", "prete", "en_livraison", "remise", "annulee"] as const;

export const etatsPaiement = ["aucun", "en_attente", "paye", "echoue", "annule"] as const;

export type EtatPaiement = (typeof etatsPaiement)[number];

export type StatutCommande = (typeof statutsCommande)[number];

export type LigneDemandee = {
  productId: string;
  quantity: number;
  options: SelectedOption[];
  note?: string;
};

export type DemandeCommande = {
  cle: string;
  restaurantId: string;
  fulfillment: string;
  nom: string;
  telephone: string;
  date?: string;
  heure?: string;
  adresse?: string;
  lines: LigneDemandee[];
  recompenseId?: string;
};

export type LigneEnregistree = {
  productId: string;
  nom: string;
  quantity: number;
  prixUnitaire: number;
  options: { groupId: string; choiceId: string; nom: string }[];
  note?: string;
  offert?: boolean;
};

export type CommandeEnregistree = {
  numero: string;
  cle: string;
  statut: StatutCommande;
  payee: boolean;
  paiement: EtatPaiement;
  stripeSessionId?: string;
  stripeSessionUrl?: string;
  carte?: { marque: string; derniers4: string };
  tentatives?: number;
  restaurantId: string;
  restaurant: string;
  fulfillment: ModeReception;
  reglement: Reglement;
  nom: string;
  telephone: string;
  adresse: string | null;
  creneauSouhaite: string | null;
  creneauConfirme: boolean;
  lines: LigneEnregistree[];
  sousTotal: number;
  remise: number;
  fraisLivraison?: number;
  fraisPaiement?: number;
  total: number;
  creeLe: string;
  historique?: { le: string; statut: StatutCommande; par: string }[];
  notifications?: { evenement: string; le: string; etat: "non_envoye"; detail: string }[];
  uberLivraisonId?: string;
  uberStatut?: string;
  rembourse?: boolean;
  remboursementId?: string;
  fidelite?: {
    pointsGagnes?: number;
    recompenseId?: string;
    recompenseNom?: string;
    pointsUtilises?: number;
    productId?: string;
  };
};

export function prixUnitaire(productId: string, options: SelectedOption[], fulfillment: "livraison" | ModeReception = "livraison", catalogue?: Product[]) {
  const product = catalogue ? catalogue.find((item) => item.id === productId) : getProduct(productId);
  if (!product) return 0;
  const base =
    fulfillment === "surplace"
      ? (product.priceOnsite ?? product.pricePickup ?? product.price)
      : fulfillment === "emporter" && product.pricePickup != null
        ? product.pricePickup
        : product.price;
  return options.reduce((total, selected) => {
    const group = product.options.find((option) => option.id === selected.groupId);
    const choice = group?.choices.find((item) => item.id === selected.choiceId);
    return total + (choice?.priceDelta ?? 0);
  }, base);
}

function telephoneValide(valeur: string) {
  const chiffres = valeur.replace(/\D/g, "");
  return chiffres.length >= 10 && chiffres.length <= 15;
}

// Le créneau est contrôlé avec les horaires du restaurant choisi, en heure de Paris.
// La réservation de capacité proprement dite reste gérée côté serveur.
function creneau(spot: Spot, fulfillment: ModeReception, date?: string, heure?: string) {
  const jour = date?.trim() ?? "";
  const horaire = heure?.trim() ?? "";
  if (!jour && !horaire) return { ok: true as const, texte: null };
  if (!jour || !horaire) return { ok: false as const, message: "Indique le jour et l’heure, ou laisse les deux vides." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(jour) || !/^\d{2}:\d{2}$/.test(horaire)) {
    return { ok: false as const, message: "Le créneau demandé n’est pas lisible." };
  }
  const dateLue = midiFrance(jour);
  if (!spot || Number.isNaN(dateLue.getTime())) return { ok: false as const, message: "Cette date n’est pas utilisable." };
  const plage = spot.hours.find((item) => item.day === jourSemaineFrance(jour));
  if (!plage || plage.closed || !plage.open || !plage.close) {
    return { ok: false as const, message: `${spot.city} est fermé ce jour-là.` };
  }
  if (horaire < plage.open || horaire > plage.close) {
    const service = fulfillment === "livraison" ? "la livraison" : fulfillment === "surplace" ? "le service" : "le retrait";
    return { ok: false as const, message: `À ${spot.city}, ${service} va de ${plage.open} à ${plage.close}.` };
  }
  return { ok: true as const, texte: `${jour} ${horaire}` };
}

function adresseLivraison(fulfillment: ModeReception, valeur: unknown) {
  if (fulfillment !== "livraison") return { ok: true as const, texte: null };
  const adresse = typeof valeur === "string" ? valeur.trim().replace(/\s+/g, " ") : "";
  if (adresse.length < 8 || adresse.length > 160) {
    return { ok: false as const, message: "Indique l’adresse de livraison : rue, code postal et ville." };
  }
  return { ok: true as const, texte: adresse };
}

export function preparerCommande(demande: DemandeCommande, catalogue?: Product[], lieux?: Spot[]): { ok: true; commande: CommandeEnregistree } | { ok: false; statut: number; message: string } {
  const trouver = (id: string) => (catalogue ?? products).find((product) => product.id === id);
  const lieuDe = (id: string) => (lieux ? lieux.find((spot) => spot.id === id) : getSpot(id));
  if (!demande || typeof demande.cle !== "string" || !/^[0-9a-f-]{36}$/i.test(demande.cle)) {
    return { ok: false, statut: 400, message: "La commande ne peut pas être suivie. Recharge la page." };
  }
  const spot = lieuDe(demande.restaurantId);
  if (!spot) return { ok: false, statut: 400, message: "Choisis Aulnay-sous-Bois ou Drancy." };
  const fulfillment = demande.fulfillment;
  if (fulfillment !== "livraison" && fulfillment !== "emporter" && fulfillment !== "surplace") {
    return { ok: false, statut: 400, message: "Choisis la livraison, le click & collect ou le sur place." };
  }
  if (fulfillment === "surplace" && !accepteSurPlace(spot.id)) {
    return { ok: false, statut: 400, message: `Le sur place est disponible seulement à Aulnay-sous-Bois.` };
  }
  const adresse = adresseLivraison(fulfillment, demande.adresse);
  if (!adresse.ok) return { ok: false, statut: 400, message: adresse.message };
  const nom = typeof demande.nom === "string" ? demande.nom.trim() : "";
  if (nom.length < 2 || nom.length > 80) return { ok: false, statut: 400, message: "Indique ton nom." };
  const telephone = typeof demande.telephone === "string" ? demande.telephone.trim() : "";
  if (!telephoneValide(telephone)) return { ok: false, statut: 400, message: "Indique un téléphone où le restaurant peut te joindre." };
  const souhait = creneau(spot, fulfillment, demande.date, demande.heure);
  if (!souhait.ok) return { ok: false, statut: 400, message: souhait.message };
  if (!Array.isArray(demande.lines) || demande.lines.length === 0 || demande.lines.length > 30) {
    return { ok: false, statut: 400, message: "Le panier est vide." };
  }

  // Les prix du navigateur ne sont jamais repris : chaque ligne est reconstruite
  // depuis la carte serveur pour éviter un panier périmé ou un montant bricolé.
  const lines: LigneEnregistree[] = [];
  for (const line of demande.lines) {
    const product = trouver(line.productId);
    const quantity = Number(line.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { ok: false, statut: 400, message: "Un plat du panier n’est plus disponible." };
    }
    const options = Array.isArray(line.options) ? line.options : [];
    for (const group of product.options) {
      const nombre = options.filter((option) => option.groupId === group.id).length;
      if (group.required && nombre === 0) {
        return { ok: false, statut: 400, message: `Il manque un choix pour ${product.name}.` };
      }
      if (group.max !== undefined && nombre > group.max) {
        return { ok: false, statut: 400, message: `Trop de choix dans ${group.name} pour ${product.name}.` };
      }
    }
    // Les instructions sont du texte libre : on nettoie et on limite la longueur.
    const note = typeof line.note === "string" ? line.note.trim().replace(/\s+/g, " ").slice(0, 200) : "";
    const details = options.flatMap((option) => {
      const group = product.options.find((item) => item.id === option.groupId);
      const choice = group?.choices.find((item) => item.id === option.choiceId);
      return choice ? [{ groupId: option.groupId, choiceId: option.choiceId, nom: choice.name }] : [];
    });
    if (details.length !== options.length) return { ok: false, statut: 400, message: `Une option de ${product.name} n’existe pas.` };
    lines.push({
      productId: product.id,
      nom: product.name,
      quantity,
      prixUnitaire: prixUnitaire(product.id, options, fulfillment, catalogue),
      options: details,
      ...(note ? { note } : {}),
    });
  }

  // Tous les montants sont arrondis au centime à la frontière du calcul.
  const sousTotal = Math.round(lines.reduce((total, line) => total + line.prixUnitaire * line.quantity, 0) * 100) / 100;
  const { discount, total } = orderTotals(sousTotal, fulfillment);
  const numero = `GM-${demande.cle.slice(0, 8).toUpperCase()}`;

  const recompenseId = typeof demande.recompenseId === "string" && demande.recompenseId.trim().length > 1
    ? demande.recompenseId.trim().slice(0, 40)
    : undefined;

  return {
    ok: true,
    commande: {
      numero,
      cle: demande.cle,
      statut: "recue",
      payee: false,
      paiement: "aucun",
      restaurantId: spot.id,
      restaurant: `${spot.city}, ${spot.street}`,
      fulfillment,
      reglement: "especes",
      nom,
      telephone,
      adresse: adresse.texte,
      creneauSouhaite: souhait.texte,
      creneauConfirme: false,
      lines,
      sousTotal,
      remise: discount,
      total,
      creeLe: new Date().toISOString(),
      ...(recompenseId ? { fidelite: { recompenseId } } : {}),
    },
  };
}

export type CartePaiement = { marque: string; derniers4: string };

export type VueFacture = {
  numero: string;
  cle: string;
  payee: boolean;
  paiement: EtatPaiement;
  reglement: Reglement;
  carte?: CartePaiement | null;
  restaurant: string;
  fulfillment: ModeReception;
  nom: string;
  telephone: string;
  adresse: string | null;
  creneauSouhaite: string | null;
  creneauConfirme?: boolean;
  statut?: StatutCommande;
  lines: { nom: string; quantity: number; prixUnitaire: number; options: string[] }[];
  sousTotal: number;
  remise: number;
  fraisLivraison?: number;
  fraisPaiement?: number;
  total: number;
  creeLe: string;
};

export function vueFacture(commande: CommandeEnregistree): VueFacture {
  return {
    numero: commande.numero,
    cle: commande.cle,
    payee: commande.payee === true,
    paiement: commande.paiement ?? "aucun",
    reglement: commande.reglement ?? (commande.payee ? "en_ligne" : "especes"),
    carte: commande.carte ?? null,
    restaurant: commande.restaurant,
    fulfillment: commande.fulfillment,
    nom: commande.nom,
    telephone: commande.telephone,
    adresse: commande.adresse ?? null,
    creneauSouhaite: commande.creneauSouhaite,
    creneauConfirme: commande.creneauConfirme === true,
    statut: commande.statut,
    lines: commande.lines.map((ligne) => ({
      nom: ligne.nom,
      quantity: ligne.quantity,
      prixUnitaire: ligne.prixUnitaire,
      options: ligne.options.map((option) => option.nom),
    })),
    sousTotal: commande.sousTotal,
    remise: commande.remise,
    fraisLivraison: commande.fraisLivraison ?? 0,
    fraisPaiement: commande.fraisPaiement ?? 0,
    total: commande.total,
    creeLe: commande.creeLe,
  };
}
