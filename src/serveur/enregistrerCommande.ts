import type { Spot } from "../donnees/lieux";
import type { Product } from "../modeles";
import type { CommandeEnregistree, DemandeCommande } from "../outils/calculCommande";
import { preparerCommande, vueFacture } from "../outils/calculCommande";
import { enrichirRecompenseCommande } from "./fideliteComptes";
import { appliquerService, type DepotReservations, type ReglagesService } from "./serviceRestaurant";

// Point d'entrée des commandes hors paiement en ligne. Le traitement garde le même
// ordre que Stripe : validation du panier, fidélité, règles de service, puis écriture.
export type DepotCommandes = {
  lire: (cle: string) => Promise<CommandeEnregistree | null>;
  ecrire: (cle: string, commande: CommandeEnregistree) => Promise<void>;
};

export async function enregistrerCommande(
  demande: DemandeCommande,
  depot: DepotCommandes,
  service?: { reglages: ReglagesService; reservations: DepotReservations; kilometres?: (adresse: string, restaurantId: string) => Promise<number | null>; catalogue?: Product[]; lieux?: Spot[] },
) {
  const preparee = preparerCommande(demande, service?.catalogue, service?.lieux);
  if (!preparee.ok) return { statut: preparee.statut, corps: { message: preparee.message } };
  // La clé UUID rend la création rejouable : un double clic renvoie la commande
  // déjà enregistrée au lieu de réserver deux créneaux.
  const deja = await depot.lire(preparee.commande.cle);
  if (deja) return { statut: 200, corps: deja };
  const avecRecompense = service
    ? enrichirRecompenseCommande(preparee.commande, service.reglages.fidelite, service.catalogue)
    : { ok: true as const, commande: preparee.commande };
  if (!avecRecompense.ok) return { statut: 400, corps: { message: avecRecompense.message } };
  const finale = service
    ? await appliquerService(avecRecompense.commande, service.reglages, service.reservations, service.kilometres)
    : { ok: true as const, commande: avecRecompense.commande };
  if (!finale.ok) return { statut: 400, corps: { message: finale.message } };
  await depot.ecrire(finale.commande.cle, finale.commande);
  return { statut: 201, corps: finale.commande };
}

export async function lireFacture(cle: string, depot: DepotCommandes) {
  // La vue facture filtre les champs internes avant exposition au client.
  if (!/^[0-9a-f-]{36}$/i.test(cle)) return { statut: 404, corps: { message: "Cette facture est introuvable." } };
  const commande = await depot.lire(cle);
  if (!commande?.numero) return { statut: 404, corps: { message: "Cette facture est introuvable." } };
  return { statut: 200, corps: vueFacture(commande) };
}
