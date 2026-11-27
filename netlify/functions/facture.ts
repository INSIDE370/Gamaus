import { getStore } from "@netlify/blobs";
import { lireFacture } from "../../src/serveur/enregistrerCommande";
import type { CommandeEnregistree } from "../../src/outils/calculCommande";

export default async (requete: Request) => {
  if (requete.method !== "GET") {
    return Response.json({ message: "Méthode refusée." }, { status: 405 });
  }
  const cle = new URL(requete.url).pathname.split("/").filter(Boolean).at(-1) ?? "";
  const stock = getStore("commandes");
  const resultat = await lireFacture(cle, {
    lire: (id) => stock.get(id, { type: "json" }) as Promise<CommandeEnregistree | null>,
    ecrire: (id, commande) => stock.setJSON(id, commande),
  });
  return Response.json(resultat.corps, { status: resultat.statut, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
};
