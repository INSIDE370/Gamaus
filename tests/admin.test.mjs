import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const serveur = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error" });
test.after(async () => {
  await serveur.close();
});
const admin = await serveur.ssrLoadModule("/src/serveur/admin.ts");

const acces = { email: "owner@example.com", motDePasse: "motdepasse-test", secret: "secret-administration" };
const maintenant = new Date().toISOString();

function commande(partiel) {
  return {
    numero: "GM-TEST0001",
    cle: "11111111-1111-4111-8111-111111111111",
    statut: "recue",
    payee: false,
    paiement: "aucun",
    restaurantId: "aulnay-sous-bois",
    restaurant: "Aulnay-sous-Bois",
    fulfillment: "emporter",
    reglement: "especes",
    nom: "Awa",
    telephone: "0611111111",
    adresse: null,
    creneauSouhaite: null,
    creneauConfirme: false,
    lines: [{ productId: "yassa", nom: "Yassa", quantity: 1, prixUnitaire: 9.9, options: [] }],
    sousTotal: 9.9,
    remise: 0.99,
    total: 8.91,
    creeLe: maintenant,
    ...partiel,
  };
}

function memoire(commandes, utilisateurs = []) {
  const stock = new Map(commandes.map((item) => [item.cle, structuredClone(item)]));
  let comptes = structuredClone(utilisateurs);
  return {
    commandes: {
      lister: async () => [...stock.values()],
      lire: async (cle) => stock.get(cle) ?? null,
      ecrire: async (cle, valeur) => {
        stock.set(cle, valeur);
      },
    },
    utilisateurs: {
      lire: async () => comptes,
      ecrire: async (valeur) => {
        comptes = valeur;
      },
    },
    lire: (cle) => stock.get(cle),
  };
}

function cookieDe(reponse) {
  const brut = reponse.headers.get("set-cookie") ?? "";
  return brut.split(";")[0];
}

test("sans secret, l'administration reste fermée", async () => {
  const depot = memoire([]);
  const reponse = await admin.repondreAdmin(new Request("http://localhost/api/admin/moi"), depot.commandes, depot.utilisateurs, { email: "", motDePasse: "", secret: "" });
  assert.equal(reponse.status, 503);
  assert.equal(depot.lire("11111111-1111-4111-8111-111111111111"), undefined);
});

test("sans session, les commandes sont refusées", async () => {
  const depot = memoire([commande({})]);
  for (const adresse of ["http://localhost/api/admin/vue", "http://localhost/vue", "http://localhost/.netlify/functions/admin/vue"]) {
    const reponse = await admin.repondreAdmin(new Request(adresse), depot.commandes, depot.utilisateurs, acces);
    assert.equal(reponse.status, 401, adresse);
  }
});

test("l'encaissé ignore les commandes non payées", async () => {
  const depot = memoire([
    commande({ payee: true, paiement: "paye", reglement: "en_ligne", total: 8.91 }),
    commande({
      cle: "22222222-2222-4222-8222-222222222222",
      numero: "GM-TEST0002",
      payee: false,
      paiement: "aucun",
      total: 5.4,
      telephone: "0622222222",
    }),
  ]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: acces.email, motDePasse: acces.motDePasse }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(entree.status, 200);
  const vue = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/vue?preset=aujourdhui", { headers: { cookie: cookieDe(entree) } }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const corps = await vue.json();
  assert.equal(corps.encaissements, 8.91);
  assert.equal(corps.commandes, 2);
  assert.equal(corps.panierMoyen, 8.91);
  assert.equal(corps.remboursements, 0);
  assert.equal(corps.clients, 2);
});

test("l'équipe ne reçoit pas le chiffre d'affaires", async () => {
  const staff = await admin.creerCompte({ email: "equipe@example.com", nom: "Équipe", motDePasse: "motdepasse-equipe", role: "staff", restaurants: ["aulnay-sous-bois"] });
  const depot = memoire([
    commande({ payee: true, paiement: "paye", reglement: "en_ligne", total: 8.91 }),
    commande({
      cle: "33333333-3333-4333-8333-333333333333",
      numero: "GM-DRancy",
      restaurantId: "drancy",
      restaurant: "Drancy",
      payee: true,
      paiement: "paye",
      total: 12,
    }),
  ], [staff]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: "equipe@example.com", motDePasse: "motdepasse-equipe" }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(entree.status, 200);
  const vue = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/vue?preset=aujourdhui", { headers: { cookie: cookieDe(entree) } }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const corps = await vue.json();
  assert.equal(corps.chiffres, false);
  assert.equal(corps.encaissements, null);
  assert.equal(corps.panierMoyen, null);
  assert.equal(corps.commandes, 1);
  assert.equal(corps.recentes[0].total, 0);
  assert.equal(JSON.stringify(corps).includes("8.91"), false);
});

test("un responsable ne voit que ses restaurants", async () => {
  const manager = await admin.creerCompte({ email: "responsable@example.com", nom: "Responsable", motDePasse: "motdepasse-responsable", role: "manager", restaurants: ["drancy"] });
  const depot = memoire([
    commande({ payee: true, paiement: "paye", total: 8.91 }),
    commande({
      cle: "33333333-3333-4333-8333-333333333333",
      numero: "GM-DRANCY1",
      restaurantId: "drancy",
      restaurant: "Drancy",
      payee: true,
      paiement: "paye",
      total: 7,
      nom: "Moussa",
    }),
  ], [manager]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: "responsable@example.com", motDePasse: "motdepasse-responsable" }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const liste = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/commandes?preset=30&restaurant=aulnay-sous-bois", { headers: { cookie: cookieDe(entree) } }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const corps = await liste.json();
  assert.equal(corps.total, 0);
  const detail = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/commandes/11111111-1111-4111-8111-111111111111", { headers: { cookie: cookieDe(entree) } }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(detail.status, 404);
});

test("le statut ne marque pas une commande payée et bloque la préparation sans paiement", async () => {
  const depot = memoire([
    commande({ payee: true, paiement: "paye", reglement: "en_ligne", statut: "recue" }),
    commande({
      cle: "44444444-4444-4444-8444-444444444444",
      numero: "GM-ATTENTE",
      statut: "en_attente_paiement",
      payee: false,
      paiement: "en_attente",
      reglement: "en_ligne",
    }),
  ]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: acces.email, motDePasse: acces.motDePasse }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const cookie = cookieDe(entree);
  const preparee = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/statut", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ cle: "11111111-1111-4111-8111-111111111111", statut: "en_preparation", payee: false }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const corps = await preparee.json();
  assert.equal(preparee.status, 200);
  assert.equal(corps.payee, true);
  assert.equal(corps.statut, "en_preparation");
  assert.equal(depot.lire("11111111-1111-4111-8111-111111111111").payee, true);
  const bloquee = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/statut", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ cle: "44444444-4444-4444-8444-444444444444", statut: "en_preparation" }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(bloquee.status, 400);
  assert.equal(depot.lire("44444444-4444-4444-8444-444444444444").statut, "en_attente_paiement");
  assert.equal(depot.lire("44444444-4444-4444-8444-444444444444").payee, false);
});

test("la cuisine de l'administration s'ouvre avec la session, sans code séparé", async () => {
  const depot = memoire([
    commande({ stripeSessionUrl: "https://checkout.stripe.com/secret" }),
  ]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: acces.email, motDePasse: acces.motDePasse }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const reponse = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/cuisine", { headers: { cookie: cookieDe(entree) } }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const corps = await reponse.json();
  assert.equal(reponse.status, 200);
  assert.equal(corps.commandes.length, 1);
  assert.equal(corps.commandes[0].lines[0].nom, "Yassa");
  assert.equal("stripeSessionUrl" in corps.commandes[0], false);
});

test("l'équipe et le journal ne montrent pas le secret du compte", async () => {
  const depot = memoire([
    commande({
      historique: [{ le: maintenant, statut: "recue", par: "owner@example.com" }],
      notifications: [{ evenement: "recue", le: maintenant, etat: "non_envoye", detail: "Aucun fournisseur d'e-mail ou de SMS n'est configuré." }],
    }),
  ]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: acces.email, motDePasse: acces.motDePasse }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const cookie = cookieDe(entree);
  const equipe = await admin.repondreAdmin(new Request("http://localhost/api/admin/utilisateurs", { headers: { cookie } }), depot.commandes, depot.utilisateurs, acces);
  const comptes = await equipe.json();
  assert.equal(equipe.status, 200);
  assert.equal(comptes.utilisateurs[0].email, acces.email);
  assert.equal(JSON.stringify(comptes).includes("empreinte"), false);
  assert.equal(JSON.stringify(comptes).includes("motdepasse"), false);
  const journal = await admin.repondreAdmin(new Request("http://localhost/api/admin/journal", { headers: { cookie } }), depot.commandes, depot.utilisateurs, acces);
  const lignes = await journal.json();
  assert.equal(lignes.entrees.length, 1);
  assert.equal(lignes.entrees[0].statut, "recue");
  const notes = await admin.repondreAdmin(new Request("http://localhost/api/admin/notifications", { headers: { cookie } }), depot.commandes, depot.utilisateurs, acces);
  const alertes = await notes.json();
  assert.equal(alertes.notifications[0].etat, "non_envoye");
});

test("le propriétaire ajoute, modifie et retire un compte sans exposer le mot de passe", async () => {
  const depot = memoire([]);
  const entree = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: acces.email, motDePasse: acces.motDePasse }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const cookie = cookieDe(entree);
  const creation = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/utilisateurs", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ action: "creer", nom: "Awa Diop", email: "awa@example.com", motDePasse: "motdepasse-awa", role: "staff", restaurants: ["aulnay-sous-bois"], actif: true }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const comptes = await creation.json();
  assert.equal(creation.status, 200);
  assert.equal(comptes.utilisateurs.some((compte) => compte.email === "awa@example.com"), true);
  assert.equal(JSON.stringify(comptes).includes("empreinte"), false);
  assert.equal(JSON.stringify(comptes).includes("motdepasse-awa"), false);
  const awa = comptes.utilisateurs.find((compte) => compte.email === "awa@example.com");
  const entreeAwa = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/session", { method: "POST", body: JSON.stringify({ email: "awa@example.com", motDePasse: "motdepasse-awa" }) }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(entreeAwa.status, 200);
  const cookieAwa = cookieDe(entreeAwa);
  const interdit = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/utilisateurs", {
      method: "POST",
      headers: { cookie: cookieAwa, "content-type": "application/json" },
      body: JSON.stringify({ action: "creer", nom: "Autre", email: "autre@example.com", motDePasse: "motdepasse-autre", role: "staff", restaurants: ["drancy"] }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(interdit.status, 403);
  const modifie = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/utilisateurs", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ action: "modifier", id: awa.id, nom: "Awa Cuisine", email: "awa@example.com", role: "manager", restaurants: ["drancy"], actif: true }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const apres = await modifie.json();
  assert.equal(apres.utilisateurs.find((compte) => compte.id === awa.id).role, "manager");
  const retrait = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/utilisateurs", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ action: "supprimer", id: awa.id }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  const fin = await retrait.json();
  assert.equal(retrait.status, 200);
  assert.equal(fin.utilisateurs.some((compte) => compte.email === "awa@example.com"), false);
  const moi = await admin.repondreAdmin(new Request("http://localhost/api/admin/moi", { headers: { cookie } }), depot.commandes, depot.utilisateurs, acces);
  const profil = await moi.json();
  const dernier = await admin.repondreAdmin(
    new Request("http://localhost/api/admin/utilisateurs", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ action: "supprimer", id: fin.utilisateurs.find((compte) => compte.email === profil.email).id }),
    }),
    depot.commandes,
    depot.utilisateurs,
    acces,
  );
  assert.equal(dernier.status, 400);
});
