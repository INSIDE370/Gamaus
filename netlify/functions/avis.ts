import { repondreAvis } from "../../src/serveur/repondreAvis";
import { avisNetlify } from "./depotService";

export default async (requete: Request) => {
  const depot = avisNetlify();
  return repondreAvis(requete, depot.lire, depot.ecrire);
};
