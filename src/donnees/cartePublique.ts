// Validation des retouches de carte reçues depuis l'administration.
// La carte publiée reste adossée au catalogue local pour éviter les données inconnues.
import type { Category, Product } from "../modeles";
import { categories } from "./categories";
import { getProduct, products } from "./plats";

export type RetouchePlat = {
  id: string;
  nom: string;
  prix: number;
  prixEmporter: number | null;
  prixSurPlace: number | null;
  description?: string;
  categorie?: string;
};

function euros(valeur: unknown) {
  const texte = typeof valeur === "string" ? valeur.trim().replace(",", ".") : valeur;
  if (typeof texte === "string" && texte === "") return null;
  const nombre = typeof texte === "number" ? texte : Number(texte);
  if (!Number.isFinite(nombre) || nombre < 0.5 || nombre > 80) return null;
  return Math.round(nombre * 100) / 100;
}

function vide(valeur: unknown) {
  return valeur == null || (typeof valeur === "string" && valeur.trim() === "");
}

function descriptionDe(valeur: unknown) {
  if (valeur == null) return undefined;
  if (typeof valeur !== "string") return null;
  const texte = valeur.trim().replace(/\s+/g, " ");
  if (texte.length > 240 || /[<>]/.test(texte)) return null;
  return texte;
}

function categorieDe(valeur: unknown) {
  if (valeur == null || valeur === "") return undefined;
  if (typeof valeur !== "string" || !categories.some((categorie) => categorie.id === valeur)) return null;
  return valeur;
}

export function lireRetouche(brut: unknown): RetouchePlat | null {
  if (!brut || typeof brut !== "object") return null;
  const source = brut as Partial<RetouchePlat>;
  const id = typeof source.id === "string" ? source.id : "";
  if (!getProduct(id)) return null;
  const nom = typeof source.nom === "string" ? source.nom.trim().replace(/\s+/g, " ") : "";
  if (nom.length < 2 || nom.length > 80) return null;
  const prix = euros(source.prix);
  if (prix == null) return null;
  const prixEmporter = vide(source.prixEmporter) ? null : euros(source.prixEmporter);
  const prixSurPlace = vide(source.prixSurPlace) ? null : euros(source.prixSurPlace);
  if (!vide(source.prixEmporter) && prixEmporter == null) return null;
  if (!vide(source.prixSurPlace) && prixSurPlace == null) return null;
  const description = descriptionDe("description" in source ? source.description : undefined);
  const categorie = categorieDe("categorie" in source ? source.categorie : undefined);
  if (description === null || categorie === null) return null;
  return { id, nom, prix, prixEmporter, prixSurPlace, ...(description != null ? { description } : {}), ...(categorie ? { categorie } : {}) };
}

export function lireStock(brut: unknown): RetouchePlat[] {
  if (!brut || typeof brut !== "object" || !("produits" in brut) || !Array.isArray(brut.produits)) return [];
  const vus = new Set<string>();
  return brut.produits.flatMap((item) => {
    const retouche = lireRetouche(item);
    if (!retouche || vus.has(retouche.id)) return [];
    vus.add(retouche.id);
    return [retouche];
  });
}

// On conserve l'ordre reçu puis on ajoute les catégories absentes.
export function lireOrdre(brut: unknown): string[] {
  const connus = categories.map((categorie) => categorie.id);
  const recu = brut && typeof brut === "object" && "ordre" in brut && Array.isArray(brut.ordre)
    ? brut.ordre.filter((id): id is string => typeof id === "string" && connus.includes(id))
    : [];
  const uniques: string[] = [];
  for (const id of recu) if (!uniques.includes(id)) uniques.push(id);
  return [...uniques, ...connus.filter((id) => !uniques.includes(id))];
}

export function publierCategories(brut: unknown): Category[] {
  const parId = new Map(categories.map((categorie) => [categorie.id, categorie]));
  return lireOrdre(brut).flatMap((id) => {
    const categorie = parId.get(id);
    return categorie ? [categorie] : [];
  });
}

export function publierCarte(brut: unknown): Product[] {
  const retouches = new Map(lireStock(brut).map((retouche) => [retouche.id, retouche]));
  // Chaque retouche valide est fusionnée avec la fiche complète du catalogue.
  return products.map((product) => {
    const retouche = retouches.get(product.id);
    if (!retouche) return product;
    const suivant: Product = {
      ...product,
      name: retouche.nom,
      price: retouche.prix,
      ...(retouche.description != null ? { description: retouche.description } : {}),
      ...(retouche.categorie ? { category: retouche.categorie } : {}),
    };
    if (retouche.prixEmporter == null) {
      delete suivant.pricePickup;
      delete suivant.priceOnsite;
      return suivant;
    }
    suivant.pricePickup = retouche.prixEmporter;
    suivant.priceOnsite = retouche.prixSurPlace ?? retouche.prixEmporter;
    return suivant;
  });
}
