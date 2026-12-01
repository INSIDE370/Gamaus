// Calcul des indicateurs, périodes et filtres du tableau de bord.
import { categories } from "../donnees/categories";
import { getProduct } from "../donnees/plats";
import { statutsCommande, type CommandeEnregistree, type ModeReception, type StatutCommande } from "../outils/calculCommande";

export type ResumeCommande = {
  cle: string;
  numero: string;
  nom: string;
  restaurantId: string;
  restaurant: string;
  creeLe: string;
  total: number;
  fulfillment: ModeReception;
  paiement: string;
  payee: boolean;
  statut: StatutCommande;
};

const modes: ModeReception[] = ["livraison", "emporter", "surplace"];

export function jourParis(ms: number) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

function heureParis(ms: number) {
  const heure = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date(ms));
  return Number(heure);
}

export function debutJourParis(jour: string) {
  const [annee, mois, jourMois] = jour.split("-").map(Number);
  const estime = Date.UTC(annee, mois - 1, jourMois, 0, 0, 0);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(estime));
  const lire = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return estime - ((lire("hour") % 24) * 3600 + lire("minute") * 60 + lire("second")) * 1000;
}

function jourSuivant(jour: string) {
  const [annee, mois, jourMois] = jour.split("-").map(Number);
  return new Date(Date.UTC(annee, mois - 1, jourMois + 1)).toISOString().slice(0, 10);
}

function decaler(jour: string, jours: number) {
  const [annee, mois, jourMois] = jour.split("-").map(Number);
  return new Date(Date.UTC(annee, mois - 1, jourMois + jours)).toISOString().slice(0, 10);
}

export function periodeDe(demande: { preset?: string; de?: string; a?: string }, maintenant = Date.now()) {
  const aujourdhui = jourParis(maintenant);
  const preset = demande.preset || "7";
  let de = aujourdhui;
  let a = aujourdhui;
  if (preset === "hier") {
    de = decaler(aujourdhui, -1);
    a = de;
  } else if (preset === "7") {
    de = decaler(aujourdhui, -6);
  } else if (preset === "30") {
    de = decaler(aujourdhui, -29);
  } else if (preset === "mois") {
    de = `${aujourdhui.slice(0, 8)}01`;
  } else if (preset === "perso" && demande.de && demande.a && demande.de <= demande.a) {
    de = demande.de;
    a = demande.a;
  }
  return { de, a, debut: debutJourParis(de), fin: debutJourParis(jourSuivant(a)) - 1 };
}

export function dansPeriode(commande: CommandeEnregistree, debut: number, fin: number) {
  const instant = new Date(commande.creeLe).getTime();
  return Number.isFinite(instant) && instant >= debut && instant <= fin;
}

function telephone(valeur: string) {
  return valeur.replace(/\D/g, "");
}

export function calculerVue(commandes: CommandeEnregistree[], toutes: CommandeEnregistree[], debut: number, fin: number, chiffres: boolean) {
  // Les montants restent masqués pour les rôles sans accès aux chiffres.
  const dans = commandes.filter((commande) => dansPeriode(commande, debut, fin));
  const payees = dans.filter((commande) => commande.payee && commande.rembourse !== true);
  const encaissements = Math.round(payees.reduce((total, commande) => total + commande.total, 0) * 100) / 100;
  const remboursements = Math.round(dans.filter((commande) => commande.rembourse === true).reduce((total, commande) => total + commande.total, 0) * 100) / 100;
  const comptes = {
    attentePaiement: dans.filter((commande) => commande.statut === "en_attente_paiement").length,
    recues: dans.filter((commande) => commande.statut === "recue").length,
    preparation: dans.filter((commande) => commande.statut === "en_preparation").length,
    pretes: dans.filter((commande) => commande.statut === "prete").length,
    enLivraison: dans.filter((commande) => commande.statut === "en_livraison").length,
    remises: dans.filter((commande) => commande.statut === "remise").length,
    annulees: dans.filter((commande) => commande.statut === "annulee").length,
  };
  const telephones = new Set(dans.map((commande) => telephone(commande.telephone)).filter(Boolean));
  const premiere = new Map<string, number>();
  for (const commande of toutes) {
    const tel = telephone(commande.telephone);
    const instant = new Date(commande.creeLe).getTime();
    if (!tel || !Number.isFinite(instant)) continue;
    const connu = premiere.get(tel);
    if (connu == null || instant < connu) premiere.set(tel, instant);
  }
  let nouveaux = 0;
  for (const tel of telephones) {
    const instant = premiere.get(tel);
    if (instant != null && instant >= debut && instant <= fin) nouveaux += 1;
  }

  const jours: { jour: string; commandes: number; encaissements: number }[] = [];
  for (let curseur = debut; curseur <= fin && jours.length < 62; ) {
    const jour = jourParis(curseur);
    const duJour = dans.filter((commande) => jourParis(new Date(commande.creeLe).getTime()) === jour);
    jours.push({
      jour,
      commandes: duJour.length,
      encaissements: chiffres ? Math.round(duJour.filter((commande) => commande.payee && commande.rembourse !== true).reduce((total, commande) => total + commande.total, 0) * 100) / 100 : 0,
    });
    const suivant = debutJourParis(jourSuivant(jour));
    if (suivant <= curseur) break;
    curseur = suivant;
  }

  const plats = new Map<string, number>();
  const familles = new Map<string, number>();
  for (const commande of dans.filter((item) => item.statut !== "annulee")) {
    for (const ligne of commande.lines) {
      plats.set(ligne.nom, (plats.get(ligne.nom) ?? 0) + ligne.quantity);
      const produit = getProduct(ligne.productId);
      const nom = categories.find((categorie) => categorie.id === produit?.category)?.name ?? "Hors carte actuelle";
      familles.set(nom, (familles.get(nom) ?? 0) + ligne.quantity);
    }
  }
  const heures = Array.from({ length: 24 }, (_, heure) => ({ heure, nombre: 0 }));
  for (const commande of dans) {
    const heure = heureParis(new Date(commande.creeLe).getTime());
    if (heure >= 0 && heure < 24) heures[heure].nombre += 1;
  }

  const recentes = [...dans].sort((a, b) => b.creeLe.localeCompare(a.creeLe)).slice(0, 8).map(resume);
  const alertes: { texte: string }[] = [];
  if (comptes.recues > 0) alertes.push({ texte: `${comptes.recues} commande${comptes.recues > 1 ? "s" : ""} reçue${comptes.recues > 1 ? "s" : ""} à lancer.` });
  if (comptes.attentePaiement > 0) alertes.push({ texte: `${comptes.attentePaiement} paiement${comptes.attentePaiement > 1 ? "s" : ""} encore en attente.` });
  alertes.push({ texte: "Le stock n'est pas suivi." });
  alertes.push({ texte: "Les remboursements faits hors de cet écran ne sont pas repris." });

  return {
    chiffres,
    encaissements: chiffres ? encaissements : null,
    commandes: dans.length,
    panierMoyen: chiffres && payees.length > 0 ? Math.round((encaissements / payees.length) * 100) / 100 : null,
    comptes,
    clients: telephones.size,
    nouveauxClients: nouveaux,
    remboursements: chiffres ? remboursements : null,
    jours,
    statuts: statutsCommande.map((statut) => ({ statut, nombre: dans.filter((commande) => commande.statut === statut).length })),
    modes: modes.map((mode) => ({ mode, nombre: dans.filter((commande) => commande.fulfillment === mode).length })),
    plats: [...plats.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nom, quantite]) => ({ nom, quantite })),
    categories: [...familles.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nom, quantite]) => ({ nom, quantite })),
    heures: heures.filter((heure) => heure.nombre > 0),
    recentes,
    alertes,
  };
}

export function resume(commande: CommandeEnregistree): ResumeCommande {
  return {
    cle: commande.cle,
    numero: commande.numero,
    nom: commande.nom,
    restaurantId: commande.restaurantId,
    restaurant: commande.restaurant,
    creeLe: commande.creeLe,
    total: commande.total,
    fulfillment: commande.fulfillment,
    paiement: commande.paiement ?? "aucun",
    payee: commande.payee === true,
    statut: commande.statut,
  };
}

export function filtrerListe(
  commandes: CommandeEnregistree[],
  filtre: { q?: string; statut?: string; restaurant?: string; mode?: string; paiement?: string; debut: number; fin: number },
) {
  const recherche = (filtre.q ?? "").trim().toLowerCase();
  return commandes
    .filter((commande) => dansPeriode(commande, filtre.debut, filtre.fin))
    .filter((commande) => !filtre.statut || commande.statut === filtre.statut)
    .filter((commande) => !filtre.restaurant || commande.restaurantId === filtre.restaurant)
    .filter((commande) => !filtre.mode || commande.fulfillment === filtre.mode)
    .filter((commande) => !filtre.paiement || (commande.paiement ?? "aucun") === filtre.paiement)
    .filter((commande) => !recherche || commande.numero.toLowerCase().includes(recherche) || commande.nom.toLowerCase().includes(recherche))
    .sort((a, b) => b.creeLe.localeCompare(a.creeLe));
}
