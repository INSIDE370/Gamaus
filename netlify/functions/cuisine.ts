// Fonction Netlify reliant l'écran cuisine aux commandes persistées.
import { getStore } from "@netlify/blobs";
import type { CommandeEnregistree } from "../../src/outils/calculCommande";
import { repondreCuisine } from "../../src/serveur/cuisine";
import { fideliteNetlify, reservationsNetlify } from "./depotService";

async function lister() {
  // Une entrée illisible ne doit pas bloquer l'affichage des autres commandes.
  const stock = getStore("commandes");
  const { blobs } = await stock.list();
  const commandes: CommandeEnregistree[] = [];
  for (const blob of blobs) {
    try {
      const commande = (await stock.get(blob.key, { type: "json" })) as CommandeEnregistree | null;
      if (commande && typeof commande.cle === "string" && typeof commande.numero === "string") commandes.push(commande);
    } catch {
      continue;
    }
  }
  return commandes;
}

export default async (requete: Request) => {
  const stock = getStore("commandes");
  return repondreCuisine(
    requete,
    {
      lister,
      lire: (cle) => stock.get(cle, { type: "json" }) as Promise<CommandeEnregistree | null>,
      ecrire: (cle, commande) => stock.setJSON(cle, commande).then(() => undefined),
    },
    process.env.CUISINE_CODE ?? "",
    reservationsNetlify(),
    fideliteNetlify(),
  );
};
