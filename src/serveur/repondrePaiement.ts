import Stripe from "stripe";
import type { Spot } from "../donnees/lieux";
import type { Product } from "../modeles";
import { preparerCommande, vueFacture, type CartePaiement, type CommandeEnregistree, type DemandeCommande } from "../outils/calculCommande";
import { appliquerFraisPaiement } from "../outils/fraisPaiement";
import { appliquerConfirmation, centimesDepuisEuros, lireEvenement, marquerPaiement, sessionCorrespond, type SessionObservee } from "./reglesPaiement";
import { enrichirRecompenseCommande, synchroniserCommandePayee, type DepotFidelite } from "./fideliteComptes";
import { appliquerService, type DepotReservations, type ReglagesService } from "./serviceRestaurant";

// Orchestration Stripe Checkout. La commande est recalculée côté serveur avant
// l'ouverture d'une session, puis confirmée uniquement depuis une session Stripe cohérente.
export type DepotPaiement = {
  lire: (cle: string) => Promise<CommandeEnregistree | null>;
  ecrire: (cle: string, commande: CommandeEnregistree) => Promise<void>;
};

export type SecretsPaiement = {
  secret: string;
  webhook: string;
  siteUrl: string;
};

function reponse(corps: unknown, statut: number) {
  return Response.json(corps, { status: statut, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });
}

function actionDe(requete: Request) {
  return new URL(requete.url).pathname.split("/").filter(Boolean).at(-1) ?? "";
}

function siteUtilisable(siteUrl: string) {
  const propre = siteUrl.trim().replace(/\/$/, "");
  let url: URL;
  try {
    url = new URL(propre);
  } catch {
    return null;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol === "https:") return propre;
  if (url.protocol === "http:" && local) return propre;
  return null;
}

function cleTest(secret: string) {
  return secret.startsWith("sk_test_") && secret.length > 12;
}

function secretWebhook(secret: string) {
  return secret.startsWith("whsec_") && secret.length > 10;
}

function carteDepuisSession(session: Stripe.Checkout.Session): CartePaiement | null {
  const intention = session.payment_intent;
  if (!intention || typeof intention === "string") return null;
  const methode = intention.payment_method;
  if (!methode || typeof methode === "string") return null;
  const carte = methode.card;
  if (!carte?.brand || !carte.last4) return null;
  return { marque: carte.brand, derniers4: carte.last4 };
}

function observer(session: Stripe.Checkout.Session): SessionObservee {
  return {
    id: session.id,
    payment_status: session.payment_status,
    amount_total: session.amount_total,
    currency: session.currency,
    cle: session.metadata?.cle || session.client_reference_id || null,
    carte: carteDepuisSession(session),
  };
}

async function lireDemande(requete: Request) {
  const texte = await requete.text();
  if (texte.length > 100_000) return null;
  try {
    return JSON.parse(texte) as DemandeCommande;
  } catch {
    return null;
  }
}

export type ServicePaiement = {
  reglages: ReglagesService;
  reservations: DepotReservations;
  kilometres?: (adresse: string, restaurantId: string) => Promise<number | null>;
  catalogue?: Product[];
  lieux?: Spot[];
  fidelite?: DepotFidelite;
};

async function enregistrerPaiementConfirme(
  depot: DepotPaiement,
  commande: CommandeEnregistree,
  sessionId: string,
  service?: ServicePaiement,
  carte?: CartePaiement | null,
) {
  // Cette étape est idempotente : un webhook rejoué ne recrédite ni la commande
  // ni le compte fidélité, mais peut encore compléter les informations de carte.
  const resultat = appliquerConfirmation(commande, sessionId, carte);
  let suivante = resultat.commande;
  if (!resultat.deja && service?.fidelite) {
    suivante = await synchroniserCommandePayee(service.fidelite, service.reglages.fidelite, suivante);
  }
  if (!resultat.deja || resultat.enrichie) await depot.ecrire(commande.cle, suivante);
  return suivante;
}

export async function repondrePaiement(requete: Request, depot: DepotPaiement, secrets: SecretsPaiement, service?: ServicePaiement) {
  const action = actionDe(requete);
  if (action === "webhook") return recevoirWebhook(requete, depot, secrets, service);
  if (action === "session" && requete.method === "POST") return ouvrirSession(requete, depot, secrets, service);
  if (action === "etat" && requete.method === "GET") return lireEtat(requete, depot, secrets, service);
  if (action === "annulation" && requete.method === "POST") return annuler(requete, depot, secrets, service);
  if (action === "session" || action === "etat" || action === "annulation" || action === "webhook") {
    return reponse({ message: "Méthode refusée." }, 405);
  }
  return reponse({ message: "Cette adresse n'existe pas." }, 404);
}

async function ouvrirSession(requete: Request, depot: DepotPaiement, secrets: SecretsPaiement, service?: ServicePaiement) {
  if (!cleTest(secrets.secret)) return reponse({ message: "Le paiement en ligne n'est pas ouvert. Il manque la clé de test Stripe." }, 503);
  const site = siteUtilisable(secrets.siteUrl);
  if (!site) return reponse({ message: "Le paiement en ligne n'est pas ouvert. Il manque SITE_URL." }, 503);
  const demande = await lireDemande(requete);
  if (!demande) return reponse({ message: "La commande est illisible." }, 400);
  const preparee = preparerCommande(demande, service?.catalogue, service?.lieux);
  if (!preparee.ok) return reponse({ message: preparee.message }, preparee.statut);
  const avecRecompense = service
    ? enrichirRecompenseCommande(preparee.commande, service.reglages.fidelite, service.catalogue)
    : { ok: true as const, commande: preparee.commande };
  if (!avecRecompense.ok) return reponse({ message: avecRecompense.message }, 400);
  const finale = service
    ? await appliquerService(avecRecompense.commande, service.reglages, service.reservations, service.kilometres)
    : { ok: true as const, commande: avecRecompense.commande };
  if (!finale.ok) return reponse({ message: finale.message }, 400);
  const avecFrais = appliquerFraisPaiement(finale.commande, service?.reglages.paiementEnLigne);
  const centimes = centimesDepuisEuros(avecFrais.total);
  if (centimes == null) return reponse({ message: "Ce montant ne peut pas être encaissé en ligne." }, 400);

  // La clé de commande vient du client mais respecte un UUID ; elle sert à retrouver
  // une tentative en cours sans créer plusieurs pages de paiement pour le même panier.
  const existante = await depot.lire(preparee.commande.cle);
  if (existante?.payee) return reponse({ message: "Cette commande est déjà payée.", numero: existante.numero }, 409);
  if (existante?.paiement === "en_attente" && existante.stripeSessionUrl && existante.total === avecFrais.total) {
    return reponse({ url: existante.stripeSessionUrl, numero: existante.numero }, 200);
  }

  const tentative = (existante?.tentatives ?? 0) + 1;
  let commande: CommandeEnregistree = {
    ...avecFrais,
    statut: "en_attente_paiement",
    paiement: "en_attente",
    payee: false,
    reglement: "en_ligne",
    tentatives: tentative,
  };
  await depot.ecrire(commande.cle, commande);

  const description = commande.lines.map((ligne) => `${ligne.quantity} × ${ligne.nom}`).join(", ").slice(0, 500);
  const stripe = new Stripe(secrets.secret);
  // Stripe reçoit une ligne globale : le détail complet reste dans notre commande,
  // tandis que le montant transmis est celui recalculé et converti en centimes.
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      allowed_payment_method_types: ["card"],
      client_reference_id: commande.cle,
      metadata: { cle: commande.cle, numero: commande.numero, fraisPaiement: String(commande.fraisPaiement ?? 0) },
      success_url: `${site}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/paiement/annulation?session_id={CHECKOUT_SESSION_ID}`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: centimes,
            product_data: {
              name: `GAMAUS ${commande.numero}`,
              description: [
                description,
                (commande.fraisPaiement ?? 0) > 0 ? `Dont frais de paiement en ligne ${(commande.fraisPaiement ?? 0).toFixed(2)} €` : "",
              ]
                .filter(Boolean)
                .join(" · ")
                .slice(0, 500),
            },
          },
        },
      ],
    },
    { idempotencyKey: `${commande.cle}:${tentative}` },
  );
  if (!session.url) return reponse({ message: "Stripe n'a pas ouvert la page de paiement." }, 502);
  const suivante: CommandeEnregistree = {
    ...commande,
    stripeSessionId: session.id,
    stripeSessionUrl: session.url,
  };
  await depot.ecrire(commande.cle, suivante);
  return reponse({ url: session.url, numero: suivante.numero }, 200);
}

async function confirmerSiPaye(depot: DepotPaiement, secrets: SecretsPaiement, sessionId: string, service?: ServicePaiement) {
  if (!cleTest(secrets.secret)) return { statut: 503, corps: { message: "Le paiement en ligne n'est pas ouvert." } };
  if (!sessionId.startsWith("cs_")) return { statut: 400, corps: { message: "Ce paiement est introuvable." } };
  const stripe = new Stripe(secrets.secret);
  const session = observer(
    await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.payment_method"] }),
  );
  if (!session.cle) return { statut: 404, corps: { message: "Cette commande est introuvable." } };
  const commande = await depot.lire(session.cle);
  if (!commande) return { statut: 404, corps: { message: "Cette commande est introuvable." } };
  // On recoupe montant, devise, référence et état payé avant toute bascule métier.
  const correspond = sessionCorrespond(session, commande);
  if (!correspond.ok) {
    return {
      statut: 200,
      corps: { payee: false, paiement: commande.paiement, numero: commande.numero, total: commande.total, restaurant: commande.restaurant, message: "Le paiement n'est pas confirmé." },
    };
  }
  const suivante = await enregistrerPaiementConfirme(depot, commande, session.id, service, session.carte);
  return { statut: 200, corps: resume(suivante) };
}

function resume(commande: CommandeEnregistree) {
  return {
    ...vueFacture(commande),
    message: commande.payee ? "Le paiement est confirmé." : "Le paiement n'est pas confirmé.",
    fidelite: commande.fidelite ?? null,
  };
}

async function lireEtat(requete: Request, depot: DepotPaiement, secrets: SecretsPaiement, service?: ServicePaiement) {
  const sessionId = new URL(requete.url).searchParams.get("session_id") ?? "";
  const resultat = await confirmerSiPaye(depot, secrets, sessionId, service);
  return reponse(resultat.corps, resultat.statut);
}

async function annuler(requete: Request, depot: DepotPaiement, secrets: SecretsPaiement, service?: ServicePaiement) {
  const sessionId = new URL(requete.url).searchParams.get("session_id") ?? "";
  if (!cleTest(secrets.secret)) return reponse({ message: "Le paiement en ligne n'est pas ouvert." }, 503);
  if (!sessionId.startsWith("cs_")) return reponse({ payee: false, message: "Le paiement a été annulé." }, 200);
  const stripe = new Stripe(secrets.secret);
  const session = observer(await stripe.checkout.sessions.retrieve(sessionId));
  if (session.payment_status === "paid") {
    const resultat = await confirmerSiPaye(depot, secrets, sessionId, service);
    return reponse(resultat.corps, resultat.statut);
  }
  if (session.cle) {
    const commande = await depot.lire(session.cle);
    if (commande && !commande.payee) await depot.ecrire(commande.cle, marquerPaiement(commande, "annule"));
  }
  return reponse({ payee: false, message: "Le paiement a été annulé. La commande n'est pas payée." }, 200);
}

async function recevoirWebhook(requete: Request, depot: DepotPaiement, secrets: SecretsPaiement, service?: ServicePaiement) {
  if (requete.method !== "POST") return reponse({ message: "Méthode refusée." }, 405);
  if (!secretWebhook(secrets.webhook) || !cleTest(secrets.secret)) {
    return reponse({ message: "Le paiement en ligne n'est pas ouvert." }, 503);
  }
  // Le corps brut est indispensable : le parser JSON modifierait les octets signés
  // et ferait échouer la vérification cryptographique du webhook.
  const signature = requete.headers.get("stripe-signature") ?? "";
  const corps = await requete.text();
  if (!signature || corps.length > 200_000) return reponse({ message: "La notification est invalide." }, 400);
  const stripe = new Stripe(secrets.secret);
  const lu = lireEvenement(() => stripe.webhooks.constructEvent(corps, signature, secrets.webhook));
  if (!lu.ok) return reponse({ message: lu.message }, lu.statut);
  const evenement = lu.evenement;
  if (evenement.type === "checkout.session.completed" || evenement.type === "checkout.session.async_payment_succeeded") {
    // On relit la session chez Stripe pour récupérer l'état le plus frais et la carte,
    // tout en gardant l'objet du webhook comme repli si l'appel réseau échoue.
    const brute = evenement.data.object as Stripe.Checkout.Session;
    const session = observer(
      await stripe.checkout.sessions.retrieve(brute.id, { expand: ["payment_intent.payment_method"] }).catch(() => brute),
    );
    if (!session.cle) return reponse({ message: "Cette commande est introuvable." }, 400);
    const commande = await depot.lire(session.cle);
    if (!commande) return reponse({ message: "Cette commande est introuvable." }, 404);
    const correspond = sessionCorrespond(session, commande);
    if (!correspond.ok) return reponse({ message: "Le paiement ne correspond pas à la commande." }, 400);
    await enregistrerPaiementConfirme(depot, commande, session.id, service, session.carte);
    return reponse({ recu: true }, 200);
  }
  if (evenement.type === "checkout.session.expired" || evenement.type === "checkout.session.async_payment_failed") {
    const session = observer(evenement.data.object as Stripe.Checkout.Session);
    if (session.cle) {
      const commande = await depot.lire(session.cle);
      if (commande && !commande.payee) {
        await depot.ecrire(commande.cle, marquerPaiement(commande, evenement.type.endsWith("failed") ? "echoue" : "annule"));
      }
    }
    return reponse({ recu: true }, 200);
  }
  return reponse({ recu: true }, 200);
}
