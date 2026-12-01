import { programmeParDefaut, type ProgrammeFidelite } from "../donnees/fidelite";
import { getSpot, type Spot } from "../donnees/lieux";
import type { CommandeEnregistree, ModeReception } from "../outils/calculCommande";
import { fraisPaiementParDefaut, lireFraisPaiement, type ReglagesFraisPaiement } from "../outils/fraisPaiement";
import { jourSemaineFrance, midiFrance } from "../outils/horaires";

// Règles d'exploitation communes à la commande, au devis public et à l'admin :
// zones de livraison, distance, créneaux, promotions, paiement et fidélité.
export type ZoneLivraison = {
  id: string;
  restaurantId: string;
  nom: string;
  codesPostaux: string[];
  frais: number;
  actif: boolean;
};

export type PalierDistance = { jusquaKm: number; frais: number };

export type ReglagesService = {
  livraison: { mode: "aucun" | "zones" | "distance"; zones: ZoneLivraison[] };
  distance: { paliers: PalierDistance[]; euroParKm: number; kmMax: number };
  creneaux: { actif: boolean; capacite: number; pasMinutes: number; fermes: string[]; ajoutes: string[] };
  promotion: { actif: boolean; pourcent: number };
  paiementEnLigne: ReglagesFraisPaiement;
  fidelite: ProgrammeFidelite;
};

export type EtatReservations = { etag: string; prises: Record<string, string[]> };

export type DepotReservations = {
  lire: () => Promise<EtatReservations>;
  ecrire: (etat: EtatReservations, seulementSi: string) => Promise<boolean>;
};

export function reglagesParDefaut(): ReglagesService {
  return {
    livraison: { mode: "aucun", zones: [] },
    distance: { paliers: [], euroParKm: 0, kmMax: 8 },
    creneaux: { actif: true, capacite: 4, pasMinutes: 15, fermes: [], ajoutes: [] },
    promotion: { actif: true, pourcent: 10 },
    paiementEnLigne: { ...fraisPaiementParDefaut },
    fidelite: {
      ...programmeParDefaut,
      recompenses: programmeParDefaut.recompenses.map((recompense) => ({ ...recompense })),
    },
  };
}

function euros(valeur: unknown) {
  const nombre = typeof valeur === "number" ? valeur : Number(valeur);
  if (!Number.isFinite(nombre) || nombre < 0 || nombre > 80) return null;
  return Math.round(nombre * 100) / 100;
}

export function lireReglages(brut: unknown): ReglagesService {
  const base = reglagesParDefaut();
  if (!brut || typeof brut !== "object") return base;
  const source = brut as Partial<ReglagesService>;
  const mode = source.livraison?.mode;
  if (mode === "zones" || mode === "distance" || mode === "aucun") base.livraison.mode = mode;
  if (Array.isArray(source.livraison?.zones)) {
    base.livraison.zones = source.livraison.zones.flatMap((zone) => {
      if (!zone || typeof zone !== "object") return [];
      const frais = euros(zone.frais);
      const restaurantId = typeof zone.restaurantId === "string" ? zone.restaurantId : "";
      const codes = Array.isArray(zone.codesPostaux) ? zone.codesPostaux.filter((code) => /^\d{5}$/.test(code)) : [];
      if (!getSpot(restaurantId) || frais == null || codes.length === 0 || typeof zone.nom !== "string" || zone.nom.trim().length < 2) return [];
      return [{ id: typeof zone.id === "string" && zone.id.length > 0 ? zone.id : crypto.randomUUID(), restaurantId, nom: zone.nom.trim().slice(0, 60), codesPostaux: [...new Set(codes)].slice(0, 30), frais, actif: zone.actif !== false }];
    }).slice(0, 40);
  }
  if (Array.isArray(source.distance?.paliers)) {
    base.distance.paliers = source.distance.paliers.flatMap((palier) => {
      const frais = euros(palier?.frais);
      const jusquaKm = Number(palier?.jusquaKm);
      if (frais == null || !Number.isFinite(jusquaKm) || jusquaKm <= 0 || jusquaKm > 200) return [];
      return [{ jusquaKm: Math.round(jusquaKm * 10) / 10, frais }];
    }).sort((a, b) => a.jusquaKm - b.jusquaKm).slice(0, 20);
  }
  const euroParKm = euros(source.distance?.euroParKm);
  if (euroParKm != null && euroParKm > 0) base.distance.euroParKm = euroParKm;
  const kmMax = Number(source.distance?.kmMax);
  if (Number.isFinite(kmMax) && kmMax >= 1 && kmMax <= 200) base.distance.kmMax = Math.round(kmMax * 10) / 10;
  const creneaux = source.creneaux;
  if (creneaux && typeof creneaux === "object") {
    const capacite = Number(creneaux.capacite);
    const pas = Number(creneaux.pasMinutes);
    base.creneaux.actif = creneaux.actif !== false;
    if (Number.isInteger(capacite) && capacite >= 1 && capacite <= 50) base.creneaux.capacite = capacite;
    if ([5, 10, 15, 20, 30].includes(pas)) base.creneaux.pasMinutes = pas;
    if (Array.isArray(creneaux.fermes)) {
      base.creneaux.fermes = creneaux.fermes.filter((valeur) => typeof valeur === "string" && /^[a-z0-9-]+\|\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(valeur)).slice(0, 200);
    }
    if (Array.isArray(creneaux.ajoutes)) {
      base.creneaux.ajoutes = creneaux.ajoutes.filter((valeur) => typeof valeur === "string" && /^[a-z0-9-]+\|\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(valeur)).slice(0, 200);
    }
  }
  const promotion = source.promotion;
  if (promotion && typeof promotion === "object") {
    if (typeof promotion.actif === "boolean") base.promotion.actif = promotion.actif;
    const pourcent = Number(promotion.pourcent);
    if (Number.isInteger(pourcent) && pourcent >= 0 && pourcent <= 50) base.promotion.pourcent = pourcent;
  }
  base.paiementEnLigne = lireFraisPaiement((source as { paiementEnLigne?: unknown }).paiementEnLigne);
  const fidelite = source.fidelite;
  if (fidelite && typeof fidelite === "object") {
    if (typeof fidelite.actif === "boolean") base.fidelite.actif = fidelite.actif;
    const pointsParEuro = Number(fidelite.pointsParEuro);
    const bonusEnLigne = Number(fidelite.bonusEnLigne);
    const bonusAvis = Number(fidelite.bonusAvis);
    const bonusAnniversaire = Number(fidelite.bonusAnniversaire);
    const minimumCommande = Number(fidelite.minimumCommande);
    const expirationJours = Number(fidelite.expirationJours);
    if (Number.isInteger(pointsParEuro) && pointsParEuro >= 0 && pointsParEuro <= 10) base.fidelite.pointsParEuro = pointsParEuro;
    if (Number.isInteger(bonusEnLigne) && bonusEnLigne >= 0 && bonusEnLigne <= 100) base.fidelite.bonusEnLigne = bonusEnLigne;
    if (Number.isInteger(bonusAvis) && bonusAvis >= 0 && bonusAvis <= 100) base.fidelite.bonusAvis = bonusAvis;
    if (Number.isInteger(bonusAnniversaire) && bonusAnniversaire >= 0 && bonusAnniversaire <= 100) base.fidelite.bonusAnniversaire = bonusAnniversaire;
    if (Number.isFinite(minimumCommande) && minimumCommande >= 0 && minimumCommande <= 200) {
      base.fidelite.minimumCommande = Math.round(minimumCommande * 100) / 100;
    }
    if (typeof fidelite.exclureFraisLivraison === "boolean") base.fidelite.exclureFraisLivraison = fidelite.exclureFraisLivraison;
    if (Number.isInteger(expirationJours) && expirationJours >= 0 && expirationJours <= 3650) base.fidelite.expirationJours = expirationJours;
    if (Array.isArray(fidelite.recompenses)) {
      base.fidelite.recompenses = fidelite.recompenses.flatMap((recompense, index) => {
        const points = Number(recompense?.points);
        const nom = typeof recompense?.nom === "string" ? recompense.nom.trim() : "";
        const detail = typeof recompense?.detail === "string" ? recompense.detail.trim() : "";
        const id = typeof recompense?.id === "string" && recompense.id.trim().length > 1 ? recompense.id.trim().slice(0, 40) : `palier-${index + 1}`;
        const productId = typeof recompense?.productId === "string" && recompense.productId.trim() ? recompense.productId.trim().slice(0, 60) : undefined;
        if (!Number.isInteger(points) || points < 1 || points > 5000 || nom.length < 2) return [];
        return [{
          id,
          points,
          nom: nom.slice(0, 60),
          detail: detail.slice(0, 120),
          actif: recompense?.actif !== false,
          ...(productId ? { productId } : {}),
        }];
      }).sort((a, b) => a.points - b.points).slice(0, 8);
    }
  }
  return base;
}

export function codePostal(adresse: string | null) {
  return adresse?.match(/\b\d{5}\b/)?.[0] ?? "";
}

export function fraisPourDistance(km: number, paliers: PalierDistance[]) {
  if (!Number.isFinite(km) || km < 0 || paliers.length === 0) return null;
  const palier = paliers.find((item) => km <= item.jusquaKm);
  return palier ? palier.frais : null;
}

export function cleCreneau(restaurantId: string, creneau: string) {
  return `${restaurantId}|${creneau}`;
}

function heureAlignee(creneau: string, pas: number) {
  const heure = creneau.split(" ")[1] ?? "";
  const minutes = Number(heure.slice(3, 5));
  return /^\d{2}:\d{2}$/.test(heure) && minutes % pas === 0;
}

export function completerCommande(
  commande: CommandeEnregistree,
  reglages: ReglagesService,
  km?: number | null,
): { ok: true; commande: CommandeEnregistree; reserver: boolean } | { ok: false; message: string } {
  // Les frais de livraison sont exclusifs : soit une zone postale, soit une distance
  // routière calculée. Le mode "aucun" conserve des frais à zéro.
  let frais = 0;
  if (commande.fulfillment === "livraison" && reglages.livraison.mode === "zones") {
    const code = codePostal(commande.adresse);
    const zone = reglages.livraison.zones.find((item) => item.actif && item.restaurantId === commande.restaurantId && item.codesPostaux.includes(code));
    if (!zone) return { ok: false, message: code ? "Cette adresse n'est pas desservie." : "Le code postal manque dans l'adresse." };
    frais = zone.frais;
  }
  if (commande.fulfillment === "livraison" && reglages.livraison.mode === "distance") {
    if (km == null) return { ok: false, message: "La distance routière n'est pas calculée." };
    const palier = fraisPourDistance(km, reglages.distance.paliers);
    if (palier != null) frais = palier;
    else if (reglages.distance.euroParKm > 0 && km <= reglages.distance.kmMax) frais = Math.round(km * reglages.distance.euroParKm * 100) / 100;
    else if (reglages.distance.paliers.length === 0 && reglages.distance.euroParKm <= 0) return { ok: false, message: "Aucun palier de distance n'est enregistré." };
    else return { ok: false, message: "Cette adresse est hors de la distance desservie." };
  }
  const reserve = reglages.creneaux.actif && (commande.fulfillment === "emporter" || commande.fulfillment === "livraison");
  if (reserve) {
    if (!commande.creneauSouhaite) return { ok: false, message: "Choisis un créneau." };
    const ajoute = reglages.creneaux.ajoutes.includes(cleCreneau(commande.restaurantId, commande.creneauSouhaite));
    if (!ajoute && !heureAlignee(commande.creneauSouhaite, reglages.creneaux.pasMinutes)) {
      return { ok: false, message: `Les créneaux vont de ${reglages.creneaux.pasMinutes} en ${reglages.creneaux.pasMinutes} minutes.` };
    }
    if (reglages.creneaux.fermes.includes(cleCreneau(commande.restaurantId, commande.creneauSouhaite))) {
      return { ok: false, message: "Ce créneau est fermé." };
    }
  }
  // La remise click & collect précède les frais de livraison dans le total final.
  const pourcent = commande.fulfillment === "emporter" && reglages.promotion.actif ? reglages.promotion.pourcent : 0;
  const remise = Math.round(commande.sousTotal * (pourcent / 100) * 100) / 100;
  const total = Math.round((commande.sousTotal - remise + frais) * 100) / 100;
  return {
    ok: true,
    reserver: reserve,
    commande: { ...commande, remise, fraisLivraison: frais, total, creneauConfirme: reserve },
  };
}

export function creneauxDuJour(restaurantId: string, jour: string, reglages: ReglagesService, prises: Record<string, string[]>, lieux?: Spot[]) {
  const spot = lieux ? lieux.find((item) => item.id === restaurantId) : getSpot(restaurantId);
  const date = midiFrance(jour);
  if (!spot || !/^\d{4}-\d{2}-\d{2}$/.test(jour) || Number.isNaN(date.getTime())) return [];
  const liste: { heure: string; restant: number; ouvert: boolean }[] = [];
  const poser = (heure: string) => {
    if (liste.some((item) => item.heure === heure)) return;
    const clef = cleCreneau(restaurantId, `${jour} ${heure}`);
    const pris = prises[clef]?.length ?? 0;
    const ferme = reglages.creneaux.fermes.includes(clef);
    liste.push({ heure, restant: Math.max(0, reglages.creneaux.capacite - pris), ouvert: !ferme && pris < reglages.creneaux.capacite });
  };
  const plage = spot.hours.find((item) => item.day === jourSemaineFrance(jour));
  if (plage && !plage.closed && plage.open && plage.close) {
    const [ouvertureH, ouvertureM] = plage.open.split(":").map(Number);
    const [fermetureH, fermetureM] = plage.close.split(":").map(Number);
    const debut = ouvertureH * 60 + ouvertureM;
    const fin = fermetureH * 60 + fermetureM;
    const pas = reglages.creneaux.pasMinutes;
    for (let minutes = debut; minutes <= fin; minutes += pas) {
      poser(`${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`);
    }
  }
  const prefixe = `${restaurantId}|${jour} `;
  for (const clef of reglages.creneaux.ajoutes) {
    if (clef.startsWith(prefixe)) poser(clef.slice(prefixe.length));
  }
  return liste.sort((a, b) => a.heure.localeCompare(b.heure));
}

export async function reserverCreneau(depot: DepotReservations, clef: string, cle: string, capacite: number) {
  // Écriture optimiste : si l'ETag a bougé entre lecture et écriture, on relit la
  // capacité disponible. La clé de commande rend aussi la réservation idempotente.
  for (let essai = 0; essai < 5; essai += 1) {
    const etat = await depot.lire();
    const liste = etat.prises[clef] ?? [];
    if (liste.includes(cle)) return { ok: true as const };
    if (liste.length >= capacite) return { ok: false as const, message: "Ce créneau est complet." };
    const prises = { ...etat.prises, [clef]: [...liste, cle] };
    if (await depot.ecrire({ etag: etat.etag, prises }, etat.etag)) return { ok: true as const };
  }
  return { ok: false as const, message: "Ce créneau vient d'être pris. Choisis-en un autre." };
}

export async function libererCreneau(depot: DepotReservations, cle: string) {
  for (let essai = 0; essai < 5; essai += 1) {
    const etat = await depot.lire();
    let change = false;
    const prises: Record<string, string[]> = {};
    for (const [clef, liste] of Object.entries(etat.prises)) {
      const suivante = liste.filter((item) => item !== cle);
      if (suivante.length !== liste.length) change = true;
      if (suivante.length > 0) prises[clef] = suivante;
    }
    if (!change) return;
    if (await depot.ecrire({ etag: etat.etag, prises }, etat.etag)) return;
  }
}

export function noterNotification(commande: CommandeEnregistree, evenement: string): CommandeEnregistree {
  return {
    ...commande,
    notifications: [...(commande.notifications ?? []), { evenement, le: new Date().toISOString(), etat: "non_envoye", detail: "Annoncée dans l'administration et à l'écran cuisine." }],
  };
}

export function encaisserEspeces(commande: CommandeEnregistree) {
  if (commande.reglement !== "especes" || commande.stripeSessionId) {
    return { ok: false as const, message: "Le paiement en ligne se confirme par Stripe." };
  }
  if (commande.paiement === "en_attente" || commande.statut === "en_attente_paiement") {
    return { ok: false as const, message: "Le paiement n'est pas confirmé." };
  }
  if (commande.payee) return { ok: true as const, commande };
  return { ok: true as const, commande: { ...commande, payee: true, paiement: "paye" as const } };
}

export function noterRemboursement(commande: CommandeEnregistree, remboursementId: string) {
  if (!commande.payee || !commande.stripeSessionId || commande.reglement === "especes" || !remboursementId) {
    return { ok: false as const, message: "Cette commande ne se rembourse pas ici." };
  }
  return { ok: true as const, commande: { ...commande, rembourse: true, remboursementId } };
}

export async function appliquerService(
  commande: CommandeEnregistree,
  reglages: ReglagesService,
  reservations: DepotReservations,
  kilometres?: (adresse: string, restaurantId: string) => Promise<number | null>,
) {
  // La distance n'est demandée au fournisseur cartographique que pour une livraison
  // configurée dans ce mode, afin de ne pas ralentir les autres commandes.
  let km: number | null = null;
  if (commande.fulfillment === "livraison" && reglages.livraison.mode === "distance") {
    km = kilometres && commande.adresse ? await kilometres(commande.adresse, commande.restaurantId) : null;
  }
  const complete = completerCommande(commande, reglages, km);
  if (!complete.ok || !complete.reserver || !complete.commande.creneauSouhaite) return complete;
  const pose = await reserverCreneau(reservations, cleCreneau(commande.restaurantId, complete.commande.creneauSouhaite), commande.cle, reglages.creneaux.capacite);
  if (!pose.ok) return pose;
  return complete;
}

export function devisPublic(fulfillment: ModeReception, restaurantId: string, adresse: string, reglages: ReglagesService, km?: number | null) {
  if (fulfillment !== "livraison") return { ok: true as const, applique: false, frais: 0, message: "" };
  const sansReservation = { ...reglages, creneaux: { ...reglages.creneaux, actif: false } };
  const essai = completerCommande({
    numero: "GM-DEVIS",
    cle: "00000000-0000-4000-8000-000000000000",
    statut: "recue",
    payee: false,
    paiement: "aucun",
    restaurantId,
    restaurant: "",
    fulfillment,
    reglement: "especes",
    nom: "Devis",
    telephone: "0600000000",
    adresse,
    creneauSouhaite: null,
    creneauConfirme: false,
    lines: [],
    sousTotal: 0,
    remise: 0,
    total: 0,
    creeLe: new Date().toISOString(),
  }, sansReservation, km);
  if (!essai.ok) return { ok: false as const, applique: true, frais: 0, message: essai.message };
  return { ok: true as const, applique: reglages.livraison.mode !== "aucun", frais: essai.commande.fraisLivraison ?? 0, message: "" };
}
