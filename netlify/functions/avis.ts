// Fonction Netlify reliant l'API des avis à son stockage.
import { repondreAvis } from "../../src/serveur/repondreAvis";
import { avisNetlify } from "./depotService";

export default async (requete: Request) => {
  const depot = avisNetlify();
  return repondreAvis(requete, depot.lire, depot.ecrire);
};
