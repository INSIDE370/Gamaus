const JETON = "https://auth.uber.com/oauth/v2/token";
const API = "https://api.uber.com/v1/customers";

// Client minimal Uber Direct : authentification serveur à serveur, devis de course,
// puis création ferme de la livraison avec les coordonnées client et restaurant.
export type AccesUber = { clientId: string; clientSecret: string; customerId: string };

export function uberOuvert(acces: AccesUber) {
  return acces.clientId.trim().length > 8 && acces.clientSecret.trim().length > 8 && acces.customerId.trim().length > 8;
}

async function jeton(acces: AccesUber, appel = fetch) {
  const corps = new URLSearchParams({
    client_id: acces.clientId.trim(),
    client_secret: acces.clientSecret.trim(),
    grant_type: "client_credentials",
    scope: "eats.deliveries",
  });
  const reponse = await appel(JETON, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: corps });
  if (!reponse.ok) return null;
  const json = (await reponse.json()) as { access_token?: unknown };
  return typeof json.access_token === "string" ? json.access_token : null;
}

export async function creerLivraisonUber(
  acces: AccesUber,
  demande: { pickup: string; dropoff: string; pickupNom: string; dropoffNom: string; pickupTel: string; dropoffTel: string; plats: { name: string; quantity: number }[] },
  appel = fetch,
) {
  if (!uberOuvert(acces)) {
    return { ok: false as const, message: "Uber Direct n'est pas configuré. La livraison se fait avec les livreurs du restaurant." };
  }
  const token = await jeton(acces, appel);
  if (!token) return { ok: false as const, message: "Uber Direct n'a pas ouvert de session." };
  const client = acces.customerId.trim();
  // Le devis vérifie d'abord la desserte et fournit l'identifiant exigé pour créer
  // la course. Aucun coursier n'est engagé tant que l'appel deliveries n'a pas réussi.
  const devis = await appel(`${API}/${client}/delivery_quotes`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ pickup_address: demande.pickup, dropoff_address: demande.dropoff }),
  });
  if (!devis.ok) return { ok: false as const, message: "Uber Direct n'a pas de coursier pour cette adresse." };
  const quote = (await devis.json()) as { id?: unknown };
  if (typeof quote.id !== "string") return { ok: false as const, message: "Uber Direct n'a pas confirmé le devis." };
  const creation = await appel(`${API}/${client}/deliveries`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      quote_id: quote.id,
      pickup_address: demande.pickup,
      pickup_name: demande.pickupNom,
      pickup_phone_number: demande.pickupTel,
      dropoff_address: demande.dropoff,
      dropoff_name: demande.dropoffNom,
      dropoff_phone_number: demande.dropoffTel,
      manifest_items: demande.plats,
    }),
  });
  if (!creation.ok) return { ok: false as const, message: "Uber Direct n'a pas créé la livraison." };
  const livraison = (await creation.json()) as { id?: unknown; status?: unknown };
  if (typeof livraison.id !== "string") return { ok: false as const, message: "Uber Direct n'a pas renvoyé de livraison." };
  return { ok: true as const, id: livraison.id, statut: typeof livraison.status === "string" ? livraison.status : "pending" };
}
