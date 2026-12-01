// Fonction Netlify exposant les réglages, créneaux et devis de service.
import { publierLieux } from "../../src/donnees/lieuxPublique";
import { repondreService } from "../../src/serveur/repondreService";
import { lieuxNetlify, reglagesNetlify, reservationsNetlify } from "./depotService";

export default async (requete: Request) => {
  const reglages = reglagesNetlify();
  return repondreService(requete, reglages.lireReglages, reservationsNetlify(), process.env.CARTE_API_CLE ?? "", publierLieux(await lieuxNetlify().lire()));
};
