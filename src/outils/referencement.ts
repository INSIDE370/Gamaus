// Synchronisation des métadonnées de référencement avec la page affichée.
// Pendant le pré-rendu, la valeur est lue tout de suite. Dans le navigateur, elle est appliquée après l'affichage.
import { useEffect } from "react";

export type MetaPage = {
  title: string;
  description: string;
  path: string;
};

const accueil: MetaPage = {
  title: "GAMAUS | Restaurant africain à Aulnay-sous-Bois et Drancy",
  description:
    "Cuisine africaine à Aulnay-sous-Bois et à Drancy. Poulet braisé, yassa, thiéb, mafé. Sur place, à emporter ou en livraison.",
  path: "/",
};

let courante: MetaPage = accueil;

export function reinitialiserMeta() {
  courante = accueil;
}

export function metaCourante() {
  return courante;
}

const descriptionTag = () => document.querySelector('meta[name="description"]');
const canonicalTag = () => document.querySelector('link[rel="canonical"]');

export function usePageMeta(title: string, description: string, path = "/") {
  courante = { title, description, path };
  useEffect(() => {
    const url = `https://gamaus.fr${path}`;
    document.title = title;
    descriptionTag()?.setAttribute("content", description);
    canonicalTag()?.setAttribute("href", url);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", url);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", description);
  }, [title, description, path]);
}
