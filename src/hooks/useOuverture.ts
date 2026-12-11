// L'état ouvert ou fermé dépend de l'heure de la visite.
// Il est calculé après le premier affichage pour rester identique au HTML pré-rendu.
import { useEffect, useState } from "react";
import type { DayHours } from "../donnees/horairesOuverture";
import { getOpeningStatus } from "../outils/horaires";

export function useOuverture(hours: DayHours[]) {
  const [status, setStatus] = useState<ReturnType<typeof getOpeningStatus> | null>(null);

  useEffect(() => {
    setStatus(getOpeningStatus(new Date(), hours));
  }, [hours]);

  return status;
}
