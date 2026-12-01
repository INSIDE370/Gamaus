// API publique d'activation et d'utilisation du programme de fidélité.
import { lireReglages } from "./serviceRestaurant";
import {
  activerCompte,
  appliquerExpirationDepot,
  claimAnniversaire,
  claimAvis,
  publierCompte,
  recompensePublique,
  telephoneFidelite,
  utiliserRecompense,
  type DepotFidelite,
} from "./fideliteComptes";

function reponse(corps: unknown, statut = 200) {
  return Response.json(corps, { status: statut, headers: { "cache-control": "no-store" } });
}

export async function repondreFidelite(
  requete: Request,
  depot: DepotFidelite,
  lireReglagesBrut: () => Promise<unknown>,
) {
  // L'expiration est appliquée avant toute lecture ou modification du compte.
  const programme = lireReglages(await lireReglagesBrut()).fidelite;
  const url = new URL(requete.url);
  const stock = await appliquerExpirationDepot(depot, programme);

  if (requete.method === "GET") {
    const telephone = telephoneFidelite(url.searchParams.get("telephone") ?? "");
    const compte = telephone ? stock.comptes.find((item) => item.telephone === telephone) : null;
    return reponse({
      programme: {
        ...programme,
        recompenses: programme.recompenses.map(recompensePublique),
      },
      compte: compte ? publierCompte(compte) : null,
    });
  }

  if (requete.method !== "POST") return reponse({ message: "Méthode refusée." }, 405);

  let corps: {
    action?: unknown;
    telephone?: unknown;
    nom?: unknown;
    email?: unknown;
    birthday?: unknown;
    recompenseId?: unknown;
    commandeCle?: unknown;
  };
  try {
    corps = (await requete.json()) as typeof corps;
  } catch {
    return reponse({ message: "La demande est illisible." }, 400);
  }

  const action = typeof corps.action === "string" ? corps.action : "activer";
  const telephone = typeof corps.telephone === "string" ? corps.telephone : "";

  if (action === "activer") {
    const resultat = activerCompte(
      stock,
      telephone,
      typeof corps.nom === "string" ? corps.nom : undefined,
      typeof corps.email === "string" ? corps.email : undefined,
      typeof corps.birthday === "string" ? corps.birthday : undefined,
    );
    if (!resultat.ok) return reponse({ message: resultat.message }, 400);
    await depot.ecrire(stock);
    return reponse({ compte: publierCompte(resultat.compte), programme });
  }

  if (action === "avis") {
    const resultat = claimAvis(stock, programme, telephone);
    if (!resultat.ok) return reponse({ message: resultat.message }, 400);
    await depot.ecrire(stock);
    return reponse({ compte: publierCompte(resultat.compte) });
  }

  if (action === "anniversaire") {
    const resultat = claimAnniversaire(stock, programme, telephone);
    if (!resultat.ok) return reponse({ message: resultat.message }, 400);
    await depot.ecrire(stock);
    return reponse({ compte: publierCompte(resultat.compte) });
  }

  if (action === "recompense") {
    const recompenseId = typeof corps.recompenseId === "string" ? corps.recompenseId : "";
    const commandeCle = typeof corps.commandeCle === "string" ? corps.commandeCle : undefined;
    const resultat = utiliserRecompense(stock, programme, telephone, recompenseId, commandeCle);
    if (!resultat.ok) return reponse({ message: resultat.message }, 400);
    await depot.ecrire(stock);
    return reponse({
      compte: publierCompte(resultat.compte),
      recompense: recompensePublique(resultat.recompense),
    });
  }

  return reponse({ message: "Cette action n'existe pas." }, 400);
}
