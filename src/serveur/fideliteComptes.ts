// Gestion des comptes, mouvements et récompenses du programme de fidélité.
import { getProduct } from "../donnees/plats";
import { programmeParDefaut, pointsAttendus, type ProgrammeFidelite, type RecompenseFidelite } from "../donnees/fidelite";
import type { CommandeEnregistree } from "../outils/calculCommande";

export type MotifFidelite =
  | "commande"
  | "bonus_en_ligne"
  | "avis"
  | "anniversaire"
  | "recompense"
  | "credit_admin"
  | "debit_admin"
  | "annulation"
  | "remboursement"
  | "expiration";

export type MouvementFidelite = {
  id: string;
  le: string;
  delta: number;
  soldeAvant: number;
  soldeApres: number;
  motif: MotifFidelite;
  detail: string;
  commandeCle?: string;
  ref: string;
  par?: string;
};

export type CompteFidelite = {
  telephone: string;
  points: number;
  nom?: string;
  email?: string;
  birthday?: string;
  reviewClaimed: boolean;
  birthdayClaimedYear: number | null;
  creeLe: string;
  majLe: string;
  mouvements: MouvementFidelite[];
};

export type StockFidelite = {
  comptes: CompteFidelite[];
};

export type DepotFidelite = {
  lire: () => Promise<unknown>;
  ecrire: (corps: StockFidelite) => Promise<void>;
};

export function telephoneFidelite(valeur: string) {
  const chiffres = valeur.replace(/\D/g, "");
  if (chiffres.length < 8 || chiffres.length > 15) return "";
  if (chiffres.startsWith("33") && chiffres.length === 11) return `0${chiffres.slice(2)}`;
  return chiffres;
}

export function stockVide(): StockFidelite {
  return { comptes: [] };
}

export function lireStockFidelite(brut: unknown): StockFidelite {
  if (!brut || typeof brut !== "object" || !("comptes" in brut) || !Array.isArray((brut as StockFidelite).comptes)) {
    return stockVide();
  }
  const comptes = (brut as StockFidelite).comptes.flatMap((compte) => {
    if (!compte || typeof compte !== "object") return [];
    const telephone = telephoneFidelite(typeof compte.telephone === "string" ? compte.telephone : "");
    if (!telephone) return [];
    const points = Number(compte.points);
    return [{
      telephone,
      points: Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0,
      nom: typeof compte.nom === "string" ? compte.nom.trim().slice(0, 80) : undefined,
      email: typeof compte.email === "string" ? compte.email.trim().slice(0, 120) : undefined,
      birthday: typeof compte.birthday === "string" && /^\d{4}-\d{2}-\d{2}$/.test(compte.birthday) ? compte.birthday : undefined,
      reviewClaimed: compte.reviewClaimed === true,
      birthdayClaimedYear: typeof compte.birthdayClaimedYear === "number" ? compte.birthdayClaimedYear : null,
      creeLe: typeof compte.creeLe === "string" ? compte.creeLe : new Date().toISOString(),
      majLe: typeof compte.majLe === "string" ? compte.majLe : new Date().toISOString(),
      mouvements: Array.isArray(compte.mouvements)
        ? compte.mouvements.filter((item): item is MouvementFidelite => Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.ref === "string")).slice(-200)
        : [],
    }];
  });
  return { comptes };
}

function maintenant() {
  return new Date().toISOString();
}

function jourFrance(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function trouver(stock: StockFidelite, telephone: string) {
  const cle = telephoneFidelite(telephone);
  return stock.comptes.find((compte) => compte.telephone === cle) ?? null;
}

function assurerCompte(stock: StockFidelite, telephone: string, nom?: string): CompteFidelite {
  const cle = telephoneFidelite(telephone);
  const existant = trouver(stock, cle);
  if (existant) {
    if (nom && !existant.nom) existant.nom = nom.trim().slice(0, 80);
    return existant;
  }
  const cree: CompteFidelite = {
    telephone: cle,
    points: 0,
    nom: nom?.trim().slice(0, 80) || undefined,
    reviewClaimed: false,
    birthdayClaimedYear: null,
    creeLe: maintenant(),
    majLe: maintenant(),
    mouvements: [],
  };
  stock.comptes.push(cree);
  return cree;
}

function appliquerMouvement(
  compte: CompteFidelite,
  delta: number,
  motif: MotifFidelite,
  detail: string,
  ref: string,
  commandeCle?: string,
  par?: string,
) {
  // La référence rend chaque crédit ou débit idempotent.
  if (compte.mouvements.some((mouvement) => mouvement.ref === ref)) {
    return { ok: false as const, message: "Ce mouvement est déjà enregistré.", compte };
  }
  const soldeAvant = compte.points;
  const soldeApres = soldeAvant + delta;
  if (soldeApres < 0) return { ok: false as const, message: "Solde insuffisant.", compte };
  const mouvement: MouvementFidelite = {
    id: crypto.randomUUID(),
    le: maintenant(),
    delta,
    soldeAvant,
    soldeApres,
    motif,
    detail: detail.slice(0, 160),
    ref,
    ...(commandeCle ? { commandeCle } : {}),
    ...(par ? { par } : {}),
  };
  compte.points = soldeApres;
  compte.majLe = mouvement.le;
  compte.mouvements = [...compte.mouvements, mouvement].slice(-200);
  return { ok: true as const, compte, mouvement };
}

export function publierCompte(compte: CompteFidelite) {
  return {
    telephone: compte.telephone,
    points: compte.points,
    nom: compte.nom ?? "",
    email: compte.email ?? "",
    birthday: compte.birthday ?? "",
    reviewClaimed: compte.reviewClaimed,
    birthdayClaimedYear: compte.birthdayClaimedYear,
    mouvements: [...compte.mouvements].reverse().slice(0, 40),
  };
}

export function activerCompte(stock: StockFidelite, telephone: string, nom?: string, email?: string, birthday?: string) {
  const cle = telephoneFidelite(telephone);
  if (!cle) return { ok: false as const, message: "Ce numéro n'est pas valable." };
  const compte = assurerCompte(stock, cle, nom);
  if (email && email.includes("@")) compte.email = email.trim().slice(0, 120);
  if (birthday && /^\d{4}-\d{2}-\d{2}$/.test(birthday)) compte.birthday = birthday;
  compte.majLe = maintenant();
  return { ok: true as const, compte };
}

export function calculerPointsCommande(commande: CommandeEnregistree, programme: ProgrammeFidelite) {
  if (!programme.actif) return 0;
  const totalPlats = Math.max(0, commande.sousTotal - commande.remise);
  const frais = commande.fraisLivraison ?? 0;
  return pointsAttendus(totalPlats, frais, programme, commande.reglement === "en_ligne" && commande.payee);
}

export function crediterCommande(stock: StockFidelite, programme: ProgrammeFidelite, commande: CommandeEnregistree) {
  if (!programme.actif || !commande.payee || commande.rembourse) {
    return { ok: false as const, message: "Cette commande n'ouvre pas de points.", stock };
  }
  if (commande.statut === "annulee") return { ok: false as const, message: "Commande annulée.", stock };
  const telephone = telephoneFidelite(commande.telephone);
  if (!telephone) return { ok: false as const, message: "Téléphone manquant.", stock };
  const points = calculerPointsCommande(commande, programme);
  if (points <= 0) return { ok: false as const, message: "Aucun point à créditer.", stock };
  const compte = assurerCompte(stock, telephone, commande.nom);
  const ref = `commande:${commande.cle}:credit`;
  const resultat = appliquerMouvement(compte, points, "commande", `Commande ${commande.numero}`, ref, commande.cle);
  if (!resultat.ok) return { ok: false as const, message: resultat.message, stock, deja: resultat.message.includes("déjà") };
  return { ok: true as const, stock, compte: resultat.compte, points };
}

export function annulerCreditCommande(stock: StockFidelite, commande: CommandeEnregistree, motif: MotifFidelite = "annulation") {
  const telephone = telephoneFidelite(commande.telephone);
  if (!telephone) return { ok: false as const, message: "Téléphone manquant.", stock };
  const compte = trouver(stock, telephone);
  if (!compte) return { ok: false as const, message: "Compte introuvable.", stock };
  const credit = compte.mouvements.find((mouvement) => mouvement.ref === `commande:${commande.cle}:credit`);
  if (!credit) return { ok: false as const, message: "Aucun crédit à annuler.", stock };
  const ref = `commande:${commande.cle}:${motif}`;
  const resultat = appliquerMouvement(compte, -credit.delta, motif, `Annulation ${commande.numero}`, ref, commande.cle);
  if (!resultat.ok) {
    const possible = Math.min(credit.delta, compte.points);
    if (possible <= 0) return { ok: false as const, message: resultat.message, stock };
    const force = appliquerMouvement(compte, -possible, motif, `Annulation partielle ${commande.numero}`, `${ref}:partiel`, commande.cle);
    if (!force.ok) return { ok: false as const, message: force.message, stock };
    return { ok: true as const, stock, compte: force.compte };
  }
  return { ok: true as const, stock, compte: resultat.compte };
}

export function utiliserRecompense(
  stock: StockFidelite,
  programme: ProgrammeFidelite,
  telephone: string,
  recompenseId: string,
  commandeCle?: string,
) {
  if (!programme.actif) return { ok: false as const, message: "Le programme est en pause." };
  const recompense = programme.recompenses.find((item) => item.id === recompenseId && item.actif !== false);
  if (!recompense) return { ok: false as const, message: "Cette récompense n'est pas disponible." };
  if (recompense.productId && !getProduct(recompense.productId)) {
    return { ok: false as const, message: "Le produit de cette récompense n'existe plus." };
  }
  const cle = telephoneFidelite(telephone);
  if (!cle) return { ok: false as const, message: "Ce numéro n'est pas valable." };
  const compte = trouver(stock, cle);
  if (!compte) return { ok: false as const, message: "Active d'abord ta fidélité avec ce numéro." };
  if (compte.points < recompense.points) return { ok: false as const, message: "Solde insuffisant." };
  const ref = commandeCle ? `commande:${commandeCle}:recompense:${recompense.id}` : `recompense:${recompense.id}:${crypto.randomUUID()}`;
  const resultat = appliquerMouvement(compte, -recompense.points, "recompense", recompense.nom, ref, commandeCle);
  if (!resultat.ok) return { ok: false as const, message: resultat.message };
  return { ok: true as const, stock, compte: resultat.compte, recompense };
}

export function claimAvis(stock: StockFidelite, programme: ProgrammeFidelite, telephone: string) {
  if (!programme.actif || programme.bonusAvis <= 0) return { ok: false as const, message: "Bonus indisponible." };
  const compte = trouver(stock, telephoneFidelite(telephone));
  if (!compte) return { ok: false as const, message: "Active d'abord ta fidélité." };
  if (compte.reviewClaimed) return { ok: false as const, message: "Avis déjà compté." };
  const resultat = appliquerMouvement(compte, programme.bonusAvis, "avis", "Avis Google", `avis:${compte.telephone}`);
  if (!resultat.ok) return { ok: false as const, message: resultat.message };
  compte.reviewClaimed = true;
  return { ok: true as const, stock, compte: resultat.compte };
}

export function claimAnniversaire(stock: StockFidelite, programme: ProgrammeFidelite, telephone: string) {
  if (!programme.actif || programme.bonusAnniversaire <= 0) return { ok: false as const, message: "Bonus indisponible." };
  const compte = trouver(stock, telephoneFidelite(telephone));
  if (!compte?.birthday) return { ok: false as const, message: "Enregistre ta date d'anniversaire." };
  const annee = Number(jourFrance().slice(0, 4));
  if (compte.birthday.slice(5) !== jourFrance().slice(5)) return { ok: false as const, message: "Ce n'est pas ton anniversaire aujourd'hui." };
  if (compte.birthdayClaimedYear === annee) return { ok: false as const, message: "Bonus déjà pris cette année." };
  const resultat = appliquerMouvement(compte, programme.bonusAnniversaire, "anniversaire", "Anniversaire", `anniversaire:${compte.telephone}:${annee}`);
  if (!resultat.ok) return { ok: false as const, message: resultat.message };
  compte.birthdayClaimedYear = annee;
  return { ok: true as const, stock, compte: resultat.compte };
}

export function ajusterAdmin(
  stock: StockFidelite,
  telephone: string,
  delta: number,
  detail: string,
  par: string,
) {
  const points = Math.trunc(delta);
  if (!Number.isFinite(points) || points === 0 || Math.abs(points) > 5000) {
    return { ok: false as const, message: "Le montant doit être un entier non nul (max 5 000)." };
  }
  if (detail.trim().length < 3) return { ok: false as const, message: "Indique une justification." };
  const cle = telephoneFidelite(telephone);
  if (!cle) return { ok: false as const, message: "Ce numéro n'est pas valable." };
  const compte = assurerCompte(stock, cle);
  const motif: MotifFidelite = points > 0 ? "credit_admin" : "debit_admin";
  const resultat = appliquerMouvement(compte, points, motif, detail.trim(), `admin:${cle}:${Date.now()}:${points}`, undefined, par);
  if (!resultat.ok) return { ok: false as const, message: resultat.message };
  return { ok: true as const, stock, compte: resultat.compte };
}

export function statsFidelite(stock: StockFidelite) {
  let pointsDistribues = 0;
  let pointsUtilises = 0;
  const popularite = new Map<string, number>();
  for (const compte of stock.comptes) {
    for (const mouvement of compte.mouvements) {
      if (mouvement.delta > 0) pointsDistribues += mouvement.delta;
      if (mouvement.delta < 0) pointsUtilises += -mouvement.delta;
      if (mouvement.motif === "recompense") {
        popularite.set(mouvement.detail, (popularite.get(mouvement.detail) ?? 0) + 1);
      }
    }
  }
  const populaires = [...popularite.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([nom, fois]) => ({ nom, fois }));
  return {
    clients: stock.comptes.length,
    pointsDistribues,
    pointsUtilises,
    soldeTotal: stock.comptes.reduce((somme, compte) => somme + compte.points, 0),
    populaires,
  };
}

export function chercherComptes(stock: StockFidelite, q: string) {
  const texte = q.trim().toLowerCase().replace(/\s/g, "");
  return stock.comptes
    .filter((compte) => {
      if (!texte) return true;
      return (
        compte.telephone.includes(texte.replace(/\D/g, "")) ||
        (compte.nom ?? "").toLowerCase().includes(texte) ||
        (compte.email ?? "").toLowerCase().includes(texte)
      );
    })
    .sort((a, b) => b.majLe.localeCompare(a.majLe))
    .slice(0, 50)
    .map(publierCompte);
}

export function recompensePublique(recompense: RecompenseFidelite) {
  return {
    id: recompense.id,
    points: recompense.points,
    nom: recompense.nom,
    detail: recompense.detail,
    productId: recompense.productId ?? null,
    actif: recompense.actif !== false,
    produit: recompense.productId ? getProduct(recompense.productId)?.name ?? null : null,
  };
}

export function expirerPointsCompte(compte: CompteFidelite, expirationJours: number, maintenant = Date.now()) {
  // Les débits consomment les crédits les plus anciens avant le calcul d'expiration.
  if (!Number.isInteger(expirationJours) || expirationJours <= 0 || compte.points <= 0) return false;
  const limiteMs = expirationJours * 86_400_000;
  const credits: { le: number; restant: number }[] = [];
  for (const mouvement of compte.mouvements) {
    if (mouvement.delta > 0) {
      credits.push({ le: new Date(mouvement.le).getTime(), restant: mouvement.delta });
      continue;
    }
    if (mouvement.delta >= 0) continue;
    let besoin = -mouvement.delta;
    for (const credit of credits) {
      if (besoin <= 0) break;
      const pris = Math.min(credit.restant, besoin);
      credit.restant -= pris;
      besoin -= pris;
    }
  }
  let aExpirer = 0;
  for (const credit of credits) {
    if (credit.restant > 0 && Number.isFinite(credit.le) && maintenant - credit.le >= limiteMs) {
      aExpirer += credit.restant;
    }
  }
  aExpirer = Math.min(aExpirer, compte.points);
  if (aExpirer <= 0) return false;
  const jour = jourFrance(new Date(maintenant));
  const ref = `expiration:${compte.telephone}:${jour}`;
  const resultat = appliquerMouvement(
    compte,
    -aExpirer,
    "expiration",
    `Expiration après ${expirationJours} jour${expirationJours > 1 ? "s" : ""}`,
    ref,
  );
  return resultat.ok;
}

export function expirerPointsStock(stock: StockFidelite, programme: ProgrammeFidelite, maintenant = Date.now()) {
  if (!programme.actif || programme.expirationJours <= 0) return false;
  let change = false;
  for (const compte of stock.comptes) {
    if (expirerPointsCompte(compte, programme.expirationJours, maintenant)) change = true;
  }
  return change;
}

export async function appliquerExpirationDepot(depot: DepotFidelite, programme: ProgrammeFidelite) {
  const stock = lireStockFidelite(await depot.lire());
  if (!expirerPointsStock(stock, programme)) return stock;
  await depot.ecrire(stock);
  return stock;
}

export function enrichirRecompenseCommande(
  commande: CommandeEnregistree,
  programme: ProgrammeFidelite,
  catalogue?: { id: string; name: string }[],
): { ok: true; commande: CommandeEnregistree } | { ok: false; message: string } {
  const recompenseId = commande.fidelite?.recompenseId;
  if (!recompenseId) return { ok: true, commande };
  if (!programme.actif) return { ok: false, message: "Le programme de fidélité est en pause." };
  const recompense = programme.recompenses.find((item) => item.id === recompenseId && item.actif !== false);
  if (!recompense) return { ok: false, message: "Cette récompense n'est pas disponible." };
  const lignes = commande.lines.filter((ligne) => !ligne.offert);
  if (!recompense.productId) {
    return {
      ok: true,
      commande: {
        ...commande,
        lines: lignes,
        fidelite: {
          ...commande.fidelite,
          recompenseId: recompense.id,
          recompenseNom: recompense.nom,
        },
      },
    };
  }
  const produit = catalogue?.find((item) => item.id === recompense.productId) ?? getProduct(recompense.productId);
  if (!produit) return { ok: false, message: "Le produit de cette récompense n'existe plus." };
  const ligneOfferte = {
    productId: produit.id,
    nom: `${produit.name} (offert)`,
    quantity: 1,
    prixUnitaire: 0,
    options: [] as { groupId: string; choiceId: string; nom: string }[],
    offert: true as const,
  };
  return {
    ok: true,
    commande: {
      ...commande,
      lines: [...lignes, ligneOfferte],
      fidelite: {
        ...commande.fidelite,
        recompenseId: recompense.id,
        recompenseNom: recompense.nom,
        productId: produit.id,
      },
    },
  };
}

export function restaurerRecompenseCommande(stock: StockFidelite, commande: CommandeEnregistree) {
  const telephone = telephoneFidelite(commande.telephone);
  if (!telephone || !commande.fidelite?.recompenseId) return { ok: false as const, message: "Aucune récompense à restaurer.", stock };
  const compte = trouver(stock, telephone);
  if (!compte) return { ok: false as const, message: "Compte introuvable.", stock };
  const debit = compte.mouvements.find((mouvement) => mouvement.ref === `commande:${commande.cle}:recompense:${commande.fidelite?.recompenseId}`);
  if (!debit || debit.delta >= 0) return { ok: false as const, message: "Aucun débit de récompense.", stock };
  const ref = `commande:${commande.cle}:recompense:restore`;
  const resultat = appliquerMouvement(
    compte,
    -debit.delta,
    "annulation",
    `Restauration ${commande.fidelite.recompenseNom ?? "récompense"}`,
    ref,
    commande.cle,
  );
  if (!resultat.ok) return { ok: false as const, message: resultat.message, stock };
  return { ok: true as const, stock, compte: resultat.compte };
}

export async function synchroniserCommandePayee(
  depot: DepotFidelite,
  programme: ProgrammeFidelite,
  commande: CommandeEnregistree,
) {
  const stock = await appliquerExpirationDepot(depot, programme);
  let maj = { ...commande };
  if (commande.fidelite?.recompenseId) {
    const usage = utiliserRecompense(stock, programme, commande.telephone, commande.fidelite.recompenseId, commande.cle);
    if (usage.ok) {
      maj = {
        ...maj,
        fidelite: {
          ...maj.fidelite,
          recompenseId: usage.recompense.id,
          recompenseNom: usage.recompense.nom,
          pointsUtilises: usage.recompense.points,
          ...(usage.recompense.productId ? { productId: usage.recompense.productId } : {}),
        },
      };
    }
  }
  const credit = crediterCommande(stock, programme, maj);
  if (credit.ok) {
    maj = {
      ...maj,
      fidelite: {
        ...maj.fidelite,
        pointsGagnes: credit.points,
      },
    };
  }
  if (credit.ok || (commande.fidelite?.recompenseId && maj.fidelite?.pointsUtilises)) {
    await depot.ecrire(stock);
  }
  return maj;
}

export async function synchroniserAnnulationFidelite(depot: DepotFidelite, commande: CommandeEnregistree) {
  const stock = lireStockFidelite(await depot.lire());
  const credit = annulerCreditCommande(stock, commande, commande.rembourse ? "remboursement" : "annulation");
  const recompense = restaurerRecompenseCommande(stock, commande);
  if (credit.ok || recompense.ok) await depot.ecrire(stock);
  return { ok: credit.ok || recompense.ok, credit, recompense };
}

export { programmeParDefaut };
