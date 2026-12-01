type Appel = typeof fetch;

// Intégration OpenRouteService : géocodage des deux adresses, puis distance
// réellement parcourue en voiture. On ne facture pas sur une distance à vol d'oiseau.
function coordonnees(json: unknown) {
  const feature = (json as { features?: { geometry?: { coordinates?: unknown } }[] })?.features?.[0];
  const coordinates = feature?.geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
  const lon = Number(coordinates[0]);
  const lat = Number(coordinates[1]);
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  return [lon, lat] as [number, number];
}

export function kilometresOpenRoute(json: unknown) {
  const distance = (json as { routes?: { summary?: { distance?: unknown } }[] })?.routes?.[0]?.summary?.distance;
  const metres = Number(distance);
  if (!Number.isFinite(metres) || metres < 0) return null;
  return Math.round((metres / 1000) * 10) / 10;
}

function adresseLue(json: unknown) {
  const props = (json as { features?: { properties?: { label?: unknown; name?: unknown; housenumber?: unknown; street?: unknown; postalcode?: unknown; locality?: unknown } }[] })?.features?.[0]?.properties;
  if (!props) return null;
  if (typeof props.label === "string" && props.label.trim().length >= 8) return props.label.trim().slice(0, 160);
  const parts = [props.housenumber, props.street || props.name, props.postalcode, props.locality]
    .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
    .map((part) => part.trim());
  const texte = parts.join(" ").replace(/\s+/g, " ").trim();
  return texte.length >= 8 ? texte.slice(0, 160) : null;
}

export async function adresseDepuisPosition(lat: number, lon: number, cle: string, appel: Appel = fetch) {
  if (!cle.trim()) return { ok: false as const, message: "La géolocalisation n'est pas ouverte sur le serveur." };
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { ok: false as const, message: "La position n'est pas lisible." };
  }
  const url = new URL("https://api.openrouteservice.org/geocode/reverse");
  url.searchParams.set("point.lat", String(lat));
  url.searchParams.set("point.lon", String(lon));
  url.searchParams.set("size", "1");
  url.searchParams.set("lang", "fr");
  const reponse = await appel(url, { headers: { authorization: cle } });
  if (!reponse.ok) return { ok: false as const, message: "L'adresse n'a pas pu être trouvée." };
  const adresse = adresseLue(await reponse.json());
  if (!adresse) return { ok: false as const, message: "Aucune adresse près de cette position." };
  return { ok: true as const, adresse };
}

export async function distanceOpenRoute(origine: string, destination: string, cle: string, appel: Appel = fetch) {
  if (!cle.trim()) return { ok: false as const, message: "La distance routière n'est pas calculée." };
  // Le premier résultat est retenu pour chaque adresse ; toute réponse incomplète
  // est considérée comme non exploitable plutôt que d'inventer une distance.
  const geocoder = async (texte: string) => {
    const url = new URL("https://api.openrouteservice.org/geocode/search");
    url.searchParams.set("text", texte);
    url.searchParams.set("size", "1");
    const reponse = await appel(url, { headers: { authorization: cle } });
    if (!reponse.ok) return null;
    return coordonnees(await reponse.json());
  };
  const depart = await geocoder(origine);
  const arrivee = await geocoder(destination);
  if (!depart || !arrivee) return { ok: false as const, message: "Cette adresse n'a pas été trouvée." };
  const route = await appel("https://api.openrouteservice.org/v2/directions/driving-car", {
    method: "POST",
    headers: { authorization: cle, "content-type": "application/json" },
    body: JSON.stringify({ coordinates: [depart, arrivee] }),
  });
  if (!route.ok) return { ok: false as const, message: "La distance routière n'a pas pu être calculée." };
  const km = kilometresOpenRoute(await route.json());
  if (km == null) return { ok: false as const, message: "La distance routière n'a pas pu être lue." };
  return { ok: true as const, km };
}
