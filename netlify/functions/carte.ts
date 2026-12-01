// Fonction Netlify exposant la carte et les restaurants publics.
import { publierCarte, publierCategories } from "../../src/donnees/cartePublique";
import { publierLieux } from "../../src/donnees/lieuxPublique";
import { carteNetlify, lieuxNetlify } from "./depotService";

export default async (requete: Request) => {
  if (requete.method !== "GET") {
    return Response.json({ message: "Méthode refusée." }, { status: 405 });
  }
  const brut = await carteNetlify().lire();
  return Response.json({
    produits: publierCarte(brut),
    categories: publierCategories(brut),
    lieux: publierLieux(await lieuxNetlify().lire()),
  }, { headers: { "cache-control": "no-store" } });
};
