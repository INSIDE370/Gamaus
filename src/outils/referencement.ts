// Synchronisation des métadonnées de référencement avec la page affichée.
import { useEffect } from "react";

const descriptionTag = () => document.querySelector('meta[name="description"]');
const canonicalTag = () => document.querySelector('link[rel="canonical"]');

export function usePageMeta(title: string, description: string, path = "/") {
  useEffect(() => {
    document.title = title;
    descriptionTag()?.setAttribute("content", description);
    canonicalTag()?.setAttribute("href", `https://gamaus.fr${path}`);
  }, [title, description, path]);
}
