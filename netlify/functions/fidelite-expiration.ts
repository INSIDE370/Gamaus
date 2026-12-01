// Tâche quotidienne d'expiration des points de fidélité.
import { lireReglages } from "../../src/serveur/serviceRestaurant";
import { appliquerExpirationDepot } from "../../src/serveur/fideliteComptes";
import { fideliteNetlify, reglagesNetlify } from "./depotService";

export default async () => {
  const programme = lireReglages(await reglagesNetlify().lireReglages()).fidelite;
  if (!programme.actif || programme.expirationJours <= 0) {
    return Response.json({ ok: true, expire: false, message: "Expiration inactive." });
  }
  const avant = await fideliteNetlify().lire();
  await appliquerExpirationDepot(fideliteNetlify(), programme);
  const apres = await fideliteNetlify().lire();
  return Response.json({
    ok: true,
    expire: true,
    jours: programme.expirationJours,
    change: JSON.stringify(avant) !== JSON.stringify(apres),
  });
};

export const config = {
  schedule: "@daily",
};
