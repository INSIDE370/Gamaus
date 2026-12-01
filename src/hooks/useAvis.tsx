// Charge la liste des avis visibles par les clients.
// Les avis locaux servent de repli pendant le chargement ou en cas d'erreur.
import { useEffect, useState } from "react";
import { reviews } from "../donnees/avis";
import type { Review } from "../modeles";

export function useAvisPublies() {
  const [avis, setAvis] = useState<Review[]>(reviews);

  useEffect(() => {
    const controleur = new AbortController();
    // On resynchronise après une modération ou au retour sur la fenêtre.
    const charger = () => {
      void fetch("/api/avis", { cache: "no-store", signal: controleur.signal })
        .then((reponse) => reponse.json())
        .then((corps: { avis?: Review[] }) => {
          if (Array.isArray(corps.avis)) setAvis(corps.avis);
        })
        .catch(() => undefined);
    };
    charger();
    window.addEventListener("focus", charger);
    window.addEventListener("gamaus-avis", charger);
    return () => {
      controleur.abort();
      window.removeEventListener("focus", charger);
      window.removeEventListener("gamaus-avis", charger);
    };
  }, []);

  return avis;
}
