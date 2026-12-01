import { getStore } from "@netlify/blobs";
import type { CommandeEnregistree } from "../../src/outils/calculCommande";
import { repondreAdmin, type UtilisateurAdmin } from "../../src/serveur/admin";
import { rembourserCommande } from "../../src/serveur/remboursementStripe";
import { avisNetlify, carteNetlify, fideliteNetlify, lieuxNetlify, reglagesNetlify, reservationsNetlify } from "./depotService";

// Assemblage de l'administration hébergée : commandes, comptes et réglages vivent
// dans Blobs, tandis que les secrets restent exclusivement dans l'environnement Netlify.
async function lister() {
  const stock = getStore("commandes");
  const { blobs } = await stock.list();
  const commandes: CommandeEnregistree[] = [];
  // Un blob illisible ne doit pas rendre toute l'administration indisponible.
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
  const commandes = getStore("commandes");
  const comptes = getStore("admin");
  return repondreAdmin(
    requete,
    {
      lister,
      lire: (cle) => commandes.get(cle, { type: "json" }) as Promise<CommandeEnregistree | null>,
      ecrire: (cle, commande) => commandes.setJSON(cle, commande).then(() => undefined),
    },
    {
      lire: () => comptes.get("utilisateurs", { type: "json" }) as Promise<unknown>,
      ecrire: (utilisateurs: UtilisateurAdmin[]) => comptes.setJSON("utilisateurs", utilisateurs).then(() => undefined),
    },
    {
      email: process.env.ADMIN_EMAIL ?? "",
      motDePasse: process.env.ADMIN_PASSWORD ?? "",
      secret: process.env.ADMIN_SECRET ?? "",
    },
    {
      ...reglagesNetlify(),
      reservations: reservationsNetlify(),
      uber: {
        clientId: process.env.UBER_CLIENT_ID ?? "",
        clientSecret: process.env.UBER_CLIENT_SECRET ?? "",
        customerId: process.env.UBER_CUSTOMER_ID ?? "",
      },
      rembourser: (commande) => rembourserCommande(commande, process.env.STRIPE_SECRET_KEY ?? ""),
      lireCarte: carteNetlify().lire,
      ecrireCarte: carteNetlify().ecrire,
      lireLieux: lieuxNetlify().lire,
      ecrireLieux: lieuxNetlify().ecrire,
      lireAvis: avisNetlify().lire,
      ecrireAvis: avisNetlify().ecrire,
      lireFidelite: fideliteNetlify().lire,
      ecrireFidelite: fideliteNetlify().ecrire,
    },
  );
};
