// Validation et classement des avis déposés sur le site.
// Les avis officiels et ceux des clients partagent ensuite le même format public.
import { reviews } from "./avis";
import type { Review } from "../modeles";

export type StatutAvis = "en_attente" | "publie" | "refuse";

export type AvisRecu = {
  id: string;
  author: string;
  text: string;
  source: "Sur le site";
  date: string;
  rating: number;
  statut: StatutAvis;
};

export type DepotAvis = {
  masques: string[];
  recus: AvisRecu[];
};

export type FicheAvis = Review & { officiel: boolean; statut: StatutAvis };

const decisions = ["publier", "refuser", "retirer"] as const;
export type DecisionAvis = (typeof decisions)[number];

function prenom(valeur: unknown) {
  if (typeof valeur !== "string") return null;
  const texte = valeur.trim().replace(/\s+/g, " ");
  if (texte.length < 2 || texte.length > 40) return null;
  if (!/^[\p{L}][\p{L} .'-]*$/u.test(texte)) return null;
  return texte;
}

function commentaire(valeur: unknown) {
  if (typeof valeur !== "string") return null;
  const texte = valeur.trim().replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[^\S\n]+/g, " ");
  if (texte.length < 8 || texte.length > 800 || /[<>]/.test(texte)) return null;
  return texte;
}

function note(valeur: unknown) {
  return typeof valeur === "number" && Number.isInteger(valeur) && valeur >= 1 && valeur <= 5 ? valeur : null;
}

function identifiant(valeur: unknown) {
  return typeof valeur === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valeur) ? valeur : null;
}

function lireRecu(brut: unknown): AvisRecu | null {
  if (!brut || typeof brut !== "object") return null;
  const source = brut as Partial<AvisRecu>;
  const id = identifiant(source.id);
  const author = prenom(source.author);
  const text = commentaire(source.text);
  const rating = note(source.rating);
  const statut = source.statut === "en_attente" || source.statut === "publie" || source.statut === "refuse" ? source.statut : null;
  const date = typeof source.date === "string" ? source.date.trim() : "";
  if (!id || !author || !text || rating == null || !statut || date.length < 4 || date.length > 40) return null;
  return { id, author, text, source: "Sur le site", date, rating, statut };
}

export function lireDepot(brut: unknown): DepotAvis {
  if (!brut || typeof brut !== "object") return { masques: [], recus: [] };
  const source = brut as { masques?: unknown; recus?: unknown };
  const connus = new Set(reviews.map((avis) => avis.id));
  const masques = Array.isArray(source.masques)
    ? [...new Set(source.masques.filter((id): id is string => typeof id === "string" && connus.has(id)))]
    : [];
  const vus = new Set<string>();
  // Les doublons et les entrées invalides sont écartés avant la modération.
  const recus = Array.isArray(source.recus)
    ? source.recus.flatMap((item) => {
        const avis = lireRecu(item);
        if (!avis || vus.has(avis.id)) return [];
        vus.add(avis.id);
        return [avis];
      }).slice(0, 200)
    : [];
  return { masques, recus };
}

function ficheOfficielle(avis: Review, masque: boolean): FicheAvis {
  return { ...avis, officiel: true, statut: masque ? "refuse" : "publie" };
}

function ficheRecue(avis: AvisRecu): FicheAvis {
  return { ...avis, officiel: false };
}

export function classer(brut: unknown) {
  const depot = lireDepot(brut);
  const masques = new Set(depot.masques);
  const officiels = reviews.map((avis) => ficheOfficielle(avis, masques.has(avis.id)));
  const recus = depot.recus.map(ficheRecue);
  return {
    attente: recus.filter((avis) => avis.statut === "en_attente"),
    publies: [...officiels.filter((avis) => avis.statut === "publie"), ...recus.filter((avis) => avis.statut === "publie")],
    hors: [...recus.filter((avis) => avis.statut === "refuse"), ...officiels.filter((avis) => avis.statut === "refuse")],
  };
}

// Seuls les avis publiés quittent la file de modération.
export function publierAvis(brut: unknown): Review[] {
  const file = classer(brut);
  return file.publies.map(({ id, author, text, source, date, rating }) => ({ id, author, text, source, date, rating }));
}

export function ajouterAvis(brut: unknown, saisie: unknown, maintenant = new Date()): { ok: true; depot: DepotAvis } | { ok: false; message: string } {
  const depot = lireDepot(brut);
  if (!saisie || typeof saisie !== "object") return { ok: false, message: "La demande est illisible." };
  const source = saisie as { author?: unknown; text?: unknown; rating?: unknown };
  const author = prenom(source.author);
  const text = commentaire(source.text);
  const rating = note(source.rating);
  if (!author || !text || rating == null) return { ok: false, message: "Le prénom, la note ou le commentaire n'est pas valable." };
  if (depot.recus.filter((avis) => avis.statut === "en_attente").length >= 40) {
    return { ok: false, message: "La file de lecture est pleine." };
  }
  const deja = depot.recus.some((avis) => avis.author.toLowerCase() === author.toLowerCase() && avis.text.toLowerCase() === text.toLowerCase());
  if (deja) return { ok: false, message: "Cet avis est déjà dans la file." };
  const avis: AvisRecu = {
    id: crypto.randomUUID(),
    author,
    text,
    source: "Sur le site",
    date: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(maintenant),
    rating,
    statut: "en_attente",
  };
  return { ok: true, depot: { masques: depot.masques, recus: [avis, ...depot.recus].slice(0, 200) } };
}

export function decider(brut: unknown, id: string, decision: unknown): DepotAvis | null {
  if (typeof id !== "string" || !decisions.includes(decision as DecisionAvis)) return null;
  const depot = lireDepot(brut);
  const officiel = reviews.some((avis) => avis.id === id);
  if (officiel) {
    const masques = new Set(depot.masques);
    if (decision === "publier") masques.delete(id);
    else masques.add(id);
    return { masques: [...masques], recus: depot.recus };
  }
  const index = depot.recus.findIndex((avis) => avis.id === id);
  if (index < 0) return null;
  const statut: StatutAvis = decision === "publier" ? "publie" : "refuse";
  const recus = depot.recus.map((avis, position) => (position === index ? { ...avis, statut } : avis));
  return { masques: depot.masques, recus };
}
