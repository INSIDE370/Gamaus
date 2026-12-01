// API publique des réglages de service, créneaux et devis de livraison.
import { getSpot, type Spot } from "../donnees/lieux";
import type { ModeReception } from "../outils/calculCommande";
import { adresseDepuisPosition, distanceOpenRoute } from "./distance";
import { creneauxDuJour, devisPublic, lireReglages, type DepotReservations, type ReglagesService } from "./serviceRestaurant";

function reponse(corps: unknown, statut: number) {
  return Response.json(corps, { status: statut, headers: { "cache-control": "no-store" } });
}

export async function repondreService(
  requete: Request,
  lire: () => Promise<unknown>,
  reservations: DepotReservations,
  cleCarte = "",
  lieux?: Spot[],
) {
  const reglages = lireReglages(await lire());
  const url = new URL(requete.url);
  const action = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
  if (requete.method === "GET" && (action === "service" || action === "")) {
    return reponse({
      mode: reglages.livraison.mode,
      creneauxActifs: reglages.creneaux.actif,
      pasMinutes: reglages.creneaux.pasMinutes,
      carte: cleCarte.trim().length > 8,
      promotion: reglages.promotion,
      paiementEnLigne: reglages.paiementEnLigne,
      fidelite: reglages.fidelite,
    }, 200);
  }
  if (requete.method === "GET" && action === "creneaux") {
    const restaurant = url.searchParams.get("restaurant") ?? "";
    const date = url.searchParams.get("date") ?? "";
    if (!(lieux ? lieux.some((spot) => spot.id === restaurant) : getSpot(restaurant))) return reponse({ message: "Choisis Aulnay-sous-Bois ou Drancy." }, 400);
    const etat = await reservations.lire();
    return reponse({ creneaux: creneauxDuJour(restaurant, date, reglages, etat.prises, lieux) }, 200);
  }
  if (requete.method === "POST" && action === "position") {
    let corps: { lat?: unknown; lon?: unknown };
    try {
      corps = (await requete.json()) as { lat?: unknown; lon?: unknown };
    } catch {
      return reponse({ message: "La demande est illisible." }, 400);
    }
    const lat = Number(corps.lat);
    const lon = Number(corps.lon);
    const resultat = await adresseDepuisPosition(lat, lon, cleCarte);
    if (!resultat.ok) return reponse({ ok: false, message: resultat.message }, 200);
    return reponse({ ok: true, adresse: resultat.adresse }, 200);
  }
  if (requete.method === "POST" && action === "devis") {
    let corps: { restaurantId?: unknown; adresse?: unknown; fulfillment?: unknown };
    try {
      corps = (await requete.json()) as { restaurantId?: unknown; adresse?: unknown; fulfillment?: unknown };
    } catch {
      return reponse({ message: "La demande est illisible." }, 400);
    }
    const fulfillment = corps.fulfillment;
    const restaurantId = typeof corps.restaurantId === "string" ? corps.restaurantId : "";
    const adresse = typeof corps.adresse === "string" ? corps.adresse.trim() : "";
    if (fulfillment !== "livraison" && fulfillment !== "emporter" && fulfillment !== "surplace") {
      return reponse({ message: "Choisis la livraison, le click & collect ou le sur place." }, 400);
    }
    if (!(lieux ? lieux.some((spot) => spot.id === restaurantId) : getSpot(restaurantId))) return reponse({ message: "Choisis Aulnay-sous-Bois ou Drancy." }, 400);
    const km = await kilometres(reglages, fulfillment, restaurantId, adresse, cleCarte, lieux);
    if (typeof km === "string") return reponse({ ok: false, applique: true, frais: 0, message: km }, 200);
    return reponse(devisPublic(fulfillment, restaurantId, adresse, reglages, km), 200);
  }
  return reponse({ message: "Cette adresse n'existe pas." }, 404);
}

async function kilometres(reglages: ReglagesService, fulfillment: ModeReception, restaurantId: string, adresse: string, cleCarte: string, lieux?: Spot[]) {
  // La distance n'est calculée que lorsque la tarification au kilomètre s'applique.
  if (fulfillment !== "livraison" || reglages.livraison.mode !== "distance") return null;
  const lieu = lieux ? lieux.find((spot) => spot.id === restaurantId) : getSpot(restaurantId);
  if (!lieu) return "Choisis Aulnay-sous-Bois ou Drancy.";
  const distance = await distanceOpenRoute(`${lieu.street}, ${lieu.postalCode} ${lieu.city}`, adresse, cleCarte);
  if (!distance.ok) return distance.message;
  return distance.km;
}
