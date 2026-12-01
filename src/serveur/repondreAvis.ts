// Point d'entrée public pour consulter et déposer les avis clients.
import { ajouterAvis, publierAvis } from "../donnees/avisPublique";

export async function repondreAvis(
  requete: Request,
  lire: () => Promise<unknown>,
  ecrire: (corps: unknown) => Promise<void>,
) {
  if (requete.method === "GET") {
    return Response.json({ avis: publierAvis(await lire()) }, { headers: { "cache-control": "no-store" } });
  }
  if (requete.method !== "POST") return Response.json({ message: "Méthode refusée." }, { status: 405 });
  let corps: unknown;
  try {
    corps = await requete.json();
  } catch {
    return Response.json({ message: "La demande est illisible." }, { status: 400 });
  }
  const ajout = ajouterAvis(await lire(), corps);
  // Un nouvel avis reste en attente de modération avant sa publication.
  if (!ajout.ok) return Response.json({ message: ajout.message }, { status: 400 });
  await ecrire(ajout.depot);
  return Response.json({ message: "Merci. Ton avis est dans la file. Il s'affiche sur le site après lecture." }, { status: 201 });
}
