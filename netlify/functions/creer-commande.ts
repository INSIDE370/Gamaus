import { getStore } from "@netlify/blobs";
import { enregistrerCommande } from "../../src/serveur/enregistrerCommande";
import type { CommandeEnregistree, DemandeCommande } from "../../src/outils/calculCommande";
import { publierCarte } from "../../src/donnees/cartePublique";
import { publierLieux } from "../../src/donnees/lieuxPublique";
import { carteNetlify, lieuxNetlify, reglagesNetlify, reservationsNetlify } from "./depotService";

// Commande espèces côté Netlify : la carte et les lieux publiés sont relus avant
// chaque calcul pour ne jamais faire confiance aux prix envoyés par le navigateur.
export default async (requete: Request) => {
  if (requete.method !== "POST") {
    return Response.json({ message: "Méthode refusée." }, { status: 405 });
  }
  let demande: DemandeCommande;
  try {
    demande = (await requete.json()) as DemandeCommande;
  } catch {
    return Response.json({ message: "La commande est illisible." }, { status: 400 });
  }
  const stock = getStore("commandes");
  const reglages = reglagesNetlify();
  const resultat = await enregistrerCommande(demande, {
    lire: (cle) => stock.get(cle, { type: "json" }) as Promise<CommandeEnregistree | null>,
    ecrire: (cle, commande) => stock.setJSON(cle, commande).then(() => undefined),
  }, {
    reglages: await reglages.parses(),
    reservations: reservationsNetlify(),
    catalogue: publierCarte(await carteNetlify().lire()),
    lieux: publierLieux(await lieuxNetlify().lire()),
  });
  return Response.json(resultat.corps, { status: resultat.statut });
};
