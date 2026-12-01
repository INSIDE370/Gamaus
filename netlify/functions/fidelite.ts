// Fonction Netlify reliant l'API fidélité aux réglages et aux comptes.
import { repondreFidelite } from "../../src/serveur/repondreFidelite";
import { fideliteNetlify, reglagesNetlify } from "./depotService";

export default async (requete: Request) => {
  return repondreFidelite(requete, fideliteNetlify(), reglagesNetlify().lireReglages);
};
