import { getStore } from "@netlify/blobs";
import { lireReglages } from "../../src/serveur/serviceRestaurant";

// Adaptateurs Netlify Blobs : ils exposent la même forme de dépôts que SQLite
// afin de garder les règles métier indépendantes de l'hébergement.
export function reservationsNetlify() {
  const stock = getStore("reservations");
  return {
    lire: async () => {
      const lu = await stock.getWithMetadata("creneaux", { type: "json" as const });
      if (!lu?.data || typeof lu.data !== "object") return { etag: "", prises: {} as Record<string, string[]> };
      const prises = "prises" in lu.data && lu.data.prises && typeof lu.data.prises === "object" ? (lu.data.prises as Record<string, string[]>) : {};
      return { etag: lu.etag ?? "", prises };
    },
    ecrire: async (etat: { prises: Record<string, string[]> }, seulementSi: string) => {
      // L'ETag empêche deux clients de prendre la dernière place du même créneau.
      // Une création initiale passe par onlyIfNew, les suivantes par onlyIfMatch.
      const resultat = seulementSi
        ? await stock.setJSON("creneaux", { prises: etat.prises }, { onlyIfMatch: seulementSi })
        : await stock.setJSON("creneaux", { prises: etat.prises }, { onlyIfNew: true });
      return resultat.modified;
    },
  };
}

export function reglagesNetlify() {
  // Carte, lieux, avis et fidélité partagent le store "reglages", chacun sous
  // une clé stable. Les commandes et réservations restent dans leurs stores dédiés.
  const stock = getStore("reglages");
  return {
    lireReglages: () => stock.get("exploitation", { type: "json" as const }) as Promise<unknown>,
    ecrireReglages: (reglages: unknown) => stock.setJSON("exploitation", reglages).then(() => undefined),
    parses: async () => lireReglages(await stock.get("exploitation", { type: "json" })),
  };
}

export function lieuxNetlify() {
  const stock = getStore("reglages");
  return {
    lire: () => stock.get("lieux", { type: "json" as const }) as Promise<unknown>,
    ecrire: (corps: unknown) => stock.setJSON("lieux", corps).then(() => undefined),
  };
}

export function avisNetlify() {
  const stock = getStore("reglages");
  return {
    lire: () => stock.get("avis", { type: "json" as const }) as Promise<unknown>,
    ecrire: (corps: unknown) => stock.setJSON("avis", corps).then(() => undefined),
  };
}

export function carteNetlify() {
  const stock = getStore("reglages");
  return {
    lire: () => stock.get("carte", { type: "json" as const }) as Promise<unknown>,
    ecrire: (corps: unknown) => stock.setJSON("carte", corps).then(() => undefined),
  };
}

export function fideliteNetlify() {
  const stock = getStore("reglages");
  return {
    lire: () => stock.get("fidelite", { type: "json" as const }) as Promise<unknown>,
    ecrire: (corps: unknown) => stock.setJSON("fidelite", corps).then(() => undefined),
  };
}
