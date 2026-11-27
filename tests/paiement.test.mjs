import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const serveur = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const regles = await serveur.ssrLoadModule("/src/serveur/reglesPaiement.ts");
const calcul = await serveur.ssrLoadModule("/src/outils/calculCommande.ts");
const paiement = await serveur.ssrLoadModule("/src/serveur/repondrePaiement.ts");

const commande = {
  numero: "GM-TEST",
  cle: "11111111-1111-4111-8111-111111111111",
  statut: "en_attente_paiement",
  payee: false,
  paiement: "en_attente",
  restaurantId: "aulnay-sous-bois",
  restaurant: "Aulnay-sous-Bois",
  fulfillment: "emporter",
  nom: "Test",
  telephone: "0611111111",
  creneauSouhaite: null,
  creneauConfirme: false,
  lines: [],
  sousTotal: 6,
  remise: 0.6,
  total: 5.4,
  creeLe: "2026-10-23T12:00:00.000Z",
};

function session(montant, statut = "paid", cle = commande.cle) {
  return { id: "cs_test_1", payment_status: statut, amount_total: montant, currency: "eur", cle };
}

test("la facture PDF contient le numéro et le total", async () => {
  const { octetsFacture } = await serveur.ssrLoadModule("/src/outils/pdfFacture.ts");
  const octets = octetsFacture({
    numero: "GM-PDFTEST",
    cle: "44444444-4444-4444-8444-444444444444",
    payee: true,
    paiement: "paye",
    reglement: "en_ligne",
    restaurant: "Aulnay-sous-Bois, 19 Avenue Anatole France",
    fulfillment: "emporter",
    nom: "Test",
    telephone: "0611111111",
    adresse: null,
    creneauSouhaite: null,
    lines: [{ nom: "Yassa au poulet braisé", quantity: 1, prixUnitaire: 9.9, options: [] }],
    sousTotal: 9.9,
    remise: 0.99,
    total: 8.91,
    creeLe: "2026-10-23T12:00:00.000Z",
  });
  const texte = Buffer.from(octets).toString("latin1");
  assert.equal(texte.startsWith("%PDF-1.4"), true);
  assert.equal(texte.includes("GM-PDFTEST"), true);
  assert.equal(texte.includes("8,91"), true);
  assert.equal(texte.includes("%%EOF"), true);
  const avecLogo = octetsFacture({
    numero: "GM-PDFTEST",
    cle: "44444444-4444-4444-8444-444444444444",
    payee: true,
    paiement: "paye",
    reglement: "en_ligne",
    restaurant: "Aulnay-sous-Bois, 19 Avenue Anatole France",
    fulfillment: "emporter",
    nom: "Test",
    telephone: "0611111111",
    adresse: null,
    creneauSouhaite: null,
    lines: [{ nom: "Yassa au poulet braisé", quantity: 1, prixUnitaire: 9.9, options: [] }],
    sousTotal: 9.9,
    remise: 0.99,
    total: 8.91,
    creeLe: "2026-10-23T12:00:00.000Z",
  }, { width: 1, height: 1, rgb: new Uint8Array([47, 110, 60]) });
  assert.equal(Buffer.from(avecLogo).toString("latin1").includes("/Subtype /Image"), true);
});

test("la livraison se paie au tarif des plats, sans les −10 %", () => {
  const resultat = calcul.preparerCommande({
    cle: "33333333-3333-4333-8333-333333333333",
    restaurantId: "aulnay-sous-bois",
    fulfillment: "livraison",
    nom: "Test Livraison",
    telephone: "0611111111",
    adresse: "10 rue de Paris, 93600 Aulnay-sous-Bois",
    total: 1,
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  });
  assert.equal(resultat.ok, true);
  assert.equal(resultat.commande.total, 7);
  assert.equal(resultat.commande.remise, 0);
  assert.equal(resultat.commande.reglement, "especes");
  assert.equal(resultat.commande.payee, false);
  const sansAdresse = calcul.preparerCommande({ ...resultat.commande, fulfillment: "livraison", adresse: "rue" });
  assert.equal(sansAdresse.ok, false);
});

test("le prix client est ignoré", () => {
  const resultat = calcul.preparerCommande({
    cle: "22222222-2222-4222-8222-222222222222",
    restaurantId: "aulnay-sous-bois",
    fulfillment: "emporter",
    nom: "Test Cuisine",
    telephone: "0611111111",
    date: "2026-10-26",
    heure: "12:30",
    total: 0.01,
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  });
  assert.equal(resultat.ok, true);
  assert.equal(resultat.commande.total, 5.4);
  assert.equal(resultat.commande.payee, false);
});

test("un montant incorrect est refusé", () => {
  assert.equal(regles.sessionCorrespond(session(100), commande).ok, false);
  assert.equal(regles.sessionCorrespond(session(540, "paid", "autre"), commande).raison, "commande");
  assert.equal(regles.sessionCorrespond({ ...session(540), currency: "usd" }, commande).raison, "devise");
});

test("un paiement confirmé deux fois ne change qu'une fois", () => {
  const premiere = regles.appliquerConfirmation(commande, "cs_test_1");
  assert.equal(premiere.deja, false);
  assert.equal(premiere.commande.payee, true);
  assert.equal(premiere.commande.statut, "recue");
  const seconde = regles.appliquerConfirmation(premiere.commande, "cs_test_1");
  assert.equal(seconde.deja, true);
  assert.equal(seconde.commande.payee, true);
});

test("une notification sans signature valide est refusée", () => {
  const invalide = regles.lireEvenement(() => {
    throw new Error("signature");
  });
  assert.equal(invalide.ok, false);
  assert.equal(invalide.statut, 400);
});

test("la cuisine ne peut pas marquer une commande payée", () => {
  const payee = { ...commande, payee: true, paiement: "paye", statut: "recue" };
  const suivant = regles.statutCuisine(payee, "en_preparation");
  assert.equal(suivant.ok, true);
  assert.equal(suivant.commande.payee, true);
  const attente = regles.statutCuisine(commande, "en_preparation");
  assert.equal(attente.ok, false);
});

test("sans clé Stripe, aucune commande n'est créée ni payée", async () => {
  let ecrit = false;
  const reponse = await paiement.repondrePaiement(
    new Request("http://127.0.0.1/api/paiement/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cle: commande.cle }),
    }),
    { lire: async () => null, ecrire: async () => { ecrit = true; } },
    { secret: "", webhook: "", siteUrl: "http://localhost:5173" },
  );
  assert.equal(reponse.status, 503);
  assert.equal(ecrit, false);
});

test("une fausse signature Stripe est refusée sans écrire", async () => {
  let ecrit = false;
  const reponse = await paiement.repondrePaiement(
    new Request("http://127.0.0.1/api/paiement/webhook", {
      method: "POST",
      headers: { "stripe-signature": "t=1,v1=faux" },
      body: "{}",
    }),
    { lire: async () => commande, ecrire: async () => { ecrit = true; } },
    { secret: "sk_test_clequinexistepas", webhook: "whsec_fauxsecret", siteUrl: "http://localhost:5173" },
  );
  assert.equal(reponse.status, 400);
  assert.equal(ecrit, false);
});

test("un paiement annulé reste impayé", () => {
  const annulee = regles.marquerPaiement(commande, "annule");
  assert.equal(annulee.payee, false);
  assert.equal(annulee.paiement, "annule");
  const dejaPayee = regles.marquerPaiement({ ...commande, payee: true, paiement: "paye" }, "annule");
  assert.equal(dejaPayee.payee, true);
});

test.after(async () => {
  await serveur.close();
});
