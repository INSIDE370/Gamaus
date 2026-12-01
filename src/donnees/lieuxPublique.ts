// Validation des coordonnées et horaires saisis dans l'administration.
// Les fiches valides sont transformées en données prêtes pour le site public.
import type { DayHours } from "./horairesOuverture";
import { getSpot, spots, type Spot } from "./lieux";

const jours = [
  { day: 1, label: "Lundi" },
  { day: 2, label: "Mardi" },
  { day: 3, label: "Mercredi" },
  { day: 4, label: "Jeudi" },
  { day: 5, label: "Vendredi" },
  { day: 6, label: "Samedi" },
  { day: 0, label: "Dimanche" },
];

export type HoraireSaisi = { day: number; ferme: boolean; ouvre: string; fermeHeure: string };

export type FicheLieu = {
  id: string;
  rue: string;
  codePostal: string;
  telephone: string;
  horaires: HoraireSaisi[];
};

function heure(valeur: unknown) {
  return typeof valeur === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(valeur) ? valeur : null;
}

function telephoneInternational(affichage: string) {
  const chiffres = affichage.replace(/\D/g, "");
  if (chiffres.startsWith("33")) return `+${chiffres}`;
  if (chiffres.startsWith("0")) return `+33${chiffres.slice(1)}`;
  return `+${chiffres}`;
}

export function lireFiche(brut: unknown): FicheLieu | null {
  if (!brut || typeof brut !== "object") return null;
  const source = brut as Partial<FicheLieu>;
  const id = typeof source.id === "string" ? source.id : "";
  if (!getSpot(id)) return null;
  const rue = typeof source.rue === "string" ? source.rue.trim().replace(/\s+/g, " ") : "";
  const codePostal = typeof source.codePostal === "string" ? source.codePostal.trim() : "";
  const telephone = typeof source.telephone === "string" ? source.telephone.trim().replace(/\s+/g, " ") : "";
  const chiffres = telephone.replace(/\D/g, "");
  if (rue.length < 4 || rue.length > 80 || !/^\d{5}$/.test(codePostal) || chiffres.length < 10 || chiffres.length > 15) return null;
  if (!Array.isArray(source.horaires) || source.horaires.length !== 7) return null;
  const vus = new Set<number>();
  const horaires: HoraireSaisi[] = [];
  for (const jour of source.horaires) {
    const day = Number(jour?.day);
    if (!jours.some((item) => item.day === day) || vus.has(day)) return null;
    vus.add(day);
    const ferme = jour?.ferme === true;
    const ouvre = heure(jour?.ouvre) ?? "";
    const fermeHeure = heure(jour?.fermeHeure) ?? "";
    if (!ferme && (ouvre === "" || fermeHeure === "" || ouvre >= fermeHeure)) return null;
    horaires.push({ day, ferme, ouvre, fermeHeure });
  }
  return { id, rue, codePostal, telephone, horaires };
}

export function lireFiches(brut: unknown): FicheLieu[] {
  if (!brut || typeof brut !== "object" || !("fiches" in brut) || !Array.isArray(brut.fiches)) return [];
  const vus = new Set<string>();
  return brut.fiches.flatMap((item) => {
    const fiche = lireFiche(item);
    if (!fiche || vus.has(fiche.id)) return [];
    vus.add(fiche.id);
    return [fiche];
  });
}

function horairesPublies(fiche: FicheLieu): DayHours[] {
  return jours.map((jour) => {
    const saisi = fiche.horaires.find((item) => item.day === jour.day);
    if (!saisi || saisi.ferme) return { day: jour.day, label: jour.label, closed: true };
    return { day: jour.day, label: jour.label, open: saisi.ouvre, close: saisi.fermeHeure };
  });
}

export function publierLieux(brut: unknown): Spot[] {
  const fiches = new Map(lireFiches(brut).map((fiche) => [fiche.id, fiche]));
  // Les liens cartographiques sont recalculés à partir de l'adresse publiée.
  return spots.map((spot) => {
    const fiche = fiches.get(spot.id);
    if (!fiche) return spot;
    const destination = `${fiche.rue}, ${fiche.codePostal} ${spot.city}`;
    const recherche = encodeURIComponent(`GAMAUS ${destination}`);
    return {
      ...spot,
      street: fiche.rue,
      postalCode: fiche.codePostal,
      phoneDisplay: fiche.telephone,
      phoneTel: telephoneInternational(fiche.telephone),
      hours: horairesPublies(fiche),
      mapsDirections: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`,
      mapsPlace: `https://www.google.com/maps/search/?api=1&query=${recherche}`,
      mapsEmbed: `https://maps.google.com/maps?q=${recherche}&z=16&output=embed`,
      reviewsHref: `https://www.google.com/maps/search/?api=1&query=${recherche}`,
    };
  });
}

export function ficheDepuis(spot: Spot): FicheLieu {
  return {
    id: spot.id,
    rue: spot.street,
    codePostal: spot.postalCode,
    telephone: spot.phoneDisplay,
    horaires: jours.map((jour) => {
      const heureJour = spot.hours.find((item) => item.day === jour.day);
      const ferme = !heureJour || heureJour.closed === true || !heureJour.open || !heureJour.close;
      return { day: jour.day, ferme, ouvre: ferme ? "" : heureJour.open ?? "", fermeHeure: ferme ? "" : heureJour.close ?? "" };
    }),
  };
}
