import Stripe from "stripe";
import type { CommandeEnregistree } from "../outils/calculCommande";

// Le remboursement repart de la session Checkout enregistrée afin de retrouver
// le PaymentIntent Stripe exact, sans accepter d'identifiant fourni par le client.
export async function rembourserCommande(commande: Pick<CommandeEnregistree, "payee" | "stripeSessionId" | "reglement">, secret: string) {
  if (!commande.payee || !commande.stripeSessionId || commande.reglement === "especes" || !secret.startsWith("sk_test_")) {
    return { ok: false as const, message: "Cette commande ne se rembourse pas ici." };
  }
  const stripe = new Stripe(secret);
  const session = await stripe.checkout.sessions.retrieve(commande.stripeSessionId);
  const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!intent) return { ok: false as const, message: "Stripe n'a pas de paiement à rembourser." };
  // La clé d'idempotence protège contre un double clic ou une relance réseau.
  const remboursement = await stripe.refunds.create({ payment_intent: intent }, { idempotencyKey: `remboursement:${commande.stripeSessionId}` });
  if (remboursement.status !== "succeeded" && remboursement.status !== "pending") {
    return { ok: false as const, message: "Le remboursement n'est pas confirmé." };
  }
  return { ok: true as const, id: remboursement.id };
}
