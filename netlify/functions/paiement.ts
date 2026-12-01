import { getStore } from "@netlify/blobs";
import type { CommandeEnregistree } from "../../src/outils/calculCommande";
import { repondrePaiement } from "../../src/serveur/repondrePaiement";
import { publierCarte } from "../../src/donnees/cartePublique";
import { publierLieux } from "../../src/donnees/lieuxPublique";
import { carteNetlify, fideliteNetlify, lieuxNetlify, reglagesNetlify, reservationsNetlify } from "./depotService";

// Fonction passerelle : elle branche Stripe sur les dépôts Blobs puis délègue
// toute la validation et le traitement des webhooks au serveur métier partagé.
export default async (requete: Request) => {
  const stock = getStore("commandes");
  return repondrePaiement(
    requete,
    {
      lire: (cle) => stock.get(cle, { type: "json" }) as Promise<CommandeEnregistree | null>,
      ecrire: (cle, commande) => stock.setJSON(cle, commande).then(() => undefined),
    },
    {
      secret: process.env.STRIPE_SECRET_KEY ?? "",
      webhook: process.env.STRIPE_WEBHOOK_SECRET ?? "",
      siteUrl: process.env.SITE_URL ?? "",
    },
    {
      reglages: await reglagesNetlify().parses(),
      reservations: reservationsNetlify(),
      catalogue: publierCarte(await carteNetlify().lire()),
      lieux: publierLieux(await lieuxNetlify().lire()),
      fidelite: fideliteNetlify(),
    },
  );
};
