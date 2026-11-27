import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const serveur = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error" });
test.after(async () => {
  await serveur.close();
});
const calcul = await serveur.ssrLoadModule("/src/outils/calculCommande.ts");
const service = await serveur.ssrLoadModule("/src/serveur/serviceRestaurant.ts");
const regles = await serveur.ssrLoadModule("/src/serveur/reglesPaiement.ts");
const uber = await serveur.ssrLoadModule("/src/serveur/uberDirect.ts");
const distance = await serveur.ssrLoadModule("/src/serveur/distance.ts");

const cle = "55555555-5555-4555-8555-555555555555";

function livraison(partiel = {}) {
  return calcul.preparerCommande({
    cle,
    restaurantId: "aulnay-sous-bois",
    fulfillment: "livraison",
    nom: "Awa",
    telephone: "0611111111",
    adresse: "10 rue de Paris, 93600 Aulnay-sous-Bois",
    total: 1,
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
    ...partiel,
  });
}

function depotReservations() {
  let etag = "0";
  let prises = {};
  let file = Promise.resolve();
  return {
    lire: async () => ({ etag, prises: structuredClone(prises) }),
    ecrire: (etat, si) => {
      const resultat = file.then(async () => {
        if (si !== etag) return false;
        etag = String(Number(etag) + 1);
        prises = etat.prises;
        return true;
      });
      file = resultat.then(() => undefined, () => undefined);
      return resultat;
    },
  };
}

test("sans zone, les frais de course restent à zéro", () => {
  const preparee = livraison({ date: "2026-10-30", heure: "12:30" });
  const complete = service.completerCommande(preparee.commande, service.reglagesParDefaut());
  assert.equal(complete.ok, true);
  assert.equal(complete.commande.total, 7);
  assert.equal(complete.commande.fraisLivraison, 0);
});

test("le prix au kilomètre se calcule tout seul", () => {
  const preparee = livraison({ date: "2026-10-30", heure: "12:30" });
  const reglages = service.lireReglages({
    livraison: { mode: "distance" },
    distance: { euroParKm: 1, kmMax: 8 },
  });
  const proche = service.completerCommande(preparee.commande, reglages, 2.4);
  assert.equal(proche.ok, true);
  assert.equal(proche.commande.fraisLivraison, 2.4);
  assert.equal(proche.commande.total, 9.4);
  const loin = service.completerCommande(preparee.commande, reglages, 9);
  assert.equal(loin.ok, false);
  const etendu = service.lireReglages({
    livraison: { mode: "distance" },
    distance: { euroParKm: 1, kmMax: 8, paliers: [{ jusquaKm: 20, frais: 9 }] },
  });
  const vingt = service.completerCommande(preparee.commande, etendu, 15);
  assert.equal(vingt.ok, true);
  assert.equal(vingt.commande.fraisLivraison, 9);
});

test("une zone ajoute les frais et ignore le prix envoyé par le client", () => {
  const preparee = livraison({ date: "2026-10-30", heure: "12:30" });
  const reglages = service.lireReglages({
    livraison: { mode: "zones", zones: [{ id: "z1", restaurantId: "aulnay-sous-bois", nom: "Aulnay", codesPostaux: ["93600"], frais: 2.5, actif: true }] },
  });
  const complete = service.completerCommande(preparee.commande, reglages);
  assert.equal(complete.commande.total, 9.5);
  assert.equal(complete.commande.fraisLivraison, 2.5);
  const dehors = service.completerCommande({ ...preparee.commande, adresse: "1 rue X, 75001 Paris" }, reglages);
  assert.equal(dehors.ok, false);
});

test("un créneau complet est refusé, deux demandes simultanées n'en prennent qu'une", async () => {
  const reglages = service.lireReglages({ creneaux: { actif: true, capacite: 1, pasMinutes: 15, fermes: [] } });
  const preparee = calcul.preparerCommande({
    cle,
    restaurantId: "aulnay-sous-bois",
    fulfillment: "emporter",
    nom: "Awa",
    telephone: "0611111111",
    date: "2026-10-30",
    heure: "12:30",
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  });
  const depot = depotReservations();
  const premiere = service.appliquerService(preparee.commande, reglages, depot);
  const seconde = service.appliquerService({ ...preparee.commande, cle: "66666666-6666-4666-8666-666666666666" }, reglages, depot);
  const resultats = await Promise.all([premiere, seconde]);
  assert.equal(resultats.filter((item) => item.ok).length, 1);
  assert.equal(resultats.some((item) => !item.ok && item.message.includes("complet")), true);
  const ferme = service.completerCommande(preparee.commande, service.lireReglages({
    creneaux: { actif: true, capacite: 2, pasMinutes: 15, fermes: ["aulnay-sous-bois|2026-10-30 12:30"] },
  }));
  assert.equal(ferme.ok, false);
});

test("les espèces s'encaissent au restaurant, pas un paiement Stripe", () => {
  const especes = service.encaisserEspeces({ reglement: "especes", paiement: "aucun", statut: "recue", payee: false });
  assert.equal(especes.commande.payee, true);
  const carte = service.encaisserEspeces({ reglement: "en_ligne", paiement: "paye", statut: "recue", payee: true, stripeSessionId: "cs_test" });
  assert.equal(carte.ok, false);
  const attente = { fulfillment: "livraison", paiement: "en_attente", statut: "en_attente_paiement", payee: false };
  assert.equal(regles.statutCuisine(attente, "en_livraison").ok, false);
  assert.equal(regles.statutCuisine({ ...attente, fulfillment: "emporter", paiement: "aucun", statut: "recue" }, "en_livraison").ok, false);
});

test("aucune notification n'est marquée envoyée et Uber Direct ne part pas sans accès", async () => {
  const note = service.noterNotification({ notifications: [] }, "prete");
  assert.equal(note.notifications[0].etat, "non_envoye");
  let appele = false;
  const resultat = await uber.creerLivraisonUber({ clientId: "", clientSecret: "", customerId: "" }, {}, async () => {
    appele = true;
    return new Response("{}");
  });
  assert.equal(resultat.ok, false);
  assert.equal(appele, false);
  assert.equal(distance.kilometresOpenRoute({ routes: [{ summary: { distance: 2500 } }] }), 2.5);
  assert.equal(service.fraisPourDistance(2.5, [{ jusquaKm: 3, frais: 4 }, { jusquaKm: 6, frais: 6 }]), 4);
  assert.equal(service.fraisPourDistance(9, [{ jusquaKm: 3, frais: 4 }]), null);
});

test("la promo du click & collect suit le pourcentage défini", () => {
  const preparee = calcul.preparerCommande({
    cle,
    restaurantId: "aulnay-sous-bois",
    fulfillment: "emporter",
    nom: "Awa",
    telephone: "0611111111",
    date: "2026-10-30",
    heure: "12:30",
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  });
  const vingt = service.completerCommande(preparee.commande, service.lireReglages({ promotion: { actif: true, pourcent: 20 } }));
  assert.equal(vingt.commande.remise, 1.2);
  assert.equal(vingt.commande.total, 4.8);
  const fermee = service.completerCommande(preparee.commande, service.lireReglages({ promotion: { actif: false, pourcent: 20 } }));
  assert.equal(fermee.commande.remise, 0);
  assert.equal(fermee.commande.total, 6);
});

test("la fidélité garde le programme défini et refuse un palier vide", () => {
  const reglages = service.lireReglages({
    fidelite: {
      actif: false,
      pointsParEuro: 2,
      bonusEnLigne: 0,
      bonusAvis: 8,
      bonusAnniversaire: 15,
      recompenses: [
        { points: 80, nom: "Boisson", detail: "Une boisson de la carte" },
        { points: 0, nom: "Trop bas", detail: "" },
      ],
    },
  });
  assert.equal(reglages.fidelite.actif, false);
  assert.equal(reglages.fidelite.pointsParEuro, 2);
  assert.equal(reglages.fidelite.recompenses.length, 1);
  assert.equal(reglages.fidelite.recompenses[0].nom, "Boisson");
  assert.equal(reglages.fidelite.recompenses[0].id, "palier-1");
  assert.equal(reglages.fidelite.exclureFraisLivraison, true);
  const defaut = service.lireReglages({});
  assert.equal(defaut.fidelite.actif, true);
  assert.equal(defaut.fidelite.pointsParEuro, 1);
  assert.equal(defaut.fidelite.recompenses.length, 3);
  assert.equal(defaut.fidelite.minimumCommande, 0);
});

test("un prix modifié sur la carte est celui facturé", async () => {
  const carte = await serveur.ssrLoadModule("/src/donnees/cartePublique.ts");
  assert.equal(carte.lireRetouche({ id: "plat-invente", nom: "Nouveau plat", prix: 5 }), null);
  const publies = carte.publierCarte({
    produits: [{ id: "demi-poulet", nom: "1/2 poulet braisé", prix: 8, prixEmporter: 7, prixSurPlace: 6.5, description: "Moitié de poulet, servi avec alloco.", categorie: "poulet" }],
  });
  const preparee = calcul.preparerCommande({
    cle,
    restaurantId: "aulnay-sous-bois",
    fulfillment: "emporter",
    nom: "Awa",
    telephone: "0611111111",
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  }, publies);
  assert.equal(preparee.ok, true);
  assert.equal(preparee.commande.lines[0].prixUnitaire, 7);
  assert.equal(publies.find((plat) => plat.id === "demi-poulet").description, "Moitié de poulet, servi avec alloco.");
  assert.equal(publies.find((plat) => plat.id === "demi-poulet").category, "poulet");
  const wings = carte.publierCarte({
    produits: [{ id: "trois-wings", nom: "3 wings braisés", prix: "5,00", prixEmporter: null, prixSurPlace: "" }],
  });
  assert.equal(wings.find((plat) => plat.id === "trois-wings").price, 5);
  assert.equal(wings.find((plat) => plat.id === "trois-wings").pricePickup, undefined);
  const ordre = carte.lireOrdre({ ordre: ["boissons", "entrees", "inconnu", "entrees"] });
  assert.equal(ordre[0], "boissons");
  assert.equal(ordre[1], "entrees");
  assert.equal(ordre.includes("inconnu"), false);
  assert.equal(ordre.length, 8);
  assert.equal(carte.publierCategories({ ordre: ["boissons"] })[0].id, "boissons");
  assert.equal(carte.publierCategories({ produits: [] }).length, 8);
});

test("une fiche restaurant modifiée change l'adresse et les horaires facturables", async () => {
  const lieux = await serveur.ssrLoadModule("/src/donnees/lieuxPublique.ts");
  assert.equal(lieux.lireFiche({ id: "aulnay-sous-bois", rue: "Rue", codePostal: "93", telephone: "0143305594", horaires: [] }), null);
  const horaires = [1, 2, 3, 4, 5, 6, 0].map((day) => (
    day === 0 ? { day, ferme: true, ouvre: "", fermeHeure: "" } : { day, ferme: false, ouvre: "12:00", fermeHeure: "14:00" }
  ));
  const publies = lieux.publierLieux({
    fiches: [{ id: "aulnay-sous-bois", rue: "20 Avenue Anatole France", codePostal: "93600", telephone: "01 43 30 55 94", horaires }],
  });
  assert.equal(publies[0].street, "20 Avenue Anatole France");
  assert.equal(publies[0].hours.find((jour) => jour.day === 1).close, "14:00");
  const moduleLieux = await serveur.ssrLoadModule("/src/donnees/lieux.ts");
  assert.equal(moduleLieux.spots[0].street, "19 Avenue Anatole France");
  const tropTard = calcul.preparerCommande({
    cle,
    restaurantId: "aulnay-sous-bois",
    fulfillment: "emporter",
    nom: "Awa",
    telephone: "0611111111",
    date: "2026-11-02",
    heure: "18:00",
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  }, undefined, publies);
  assert.equal(tropTard.ok, false);
  const inchange = calcul.preparerCommande({
    cle,
    restaurantId: "aulnay-sous-bois",
    fulfillment: "emporter",
    nom: "Awa",
    telephone: "0611111111",
    date: "2026-11-02",
    heure: "18:00",
    lines: [{ productId: "demi-poulet", quantity: 1, options: [] }],
  });
  assert.equal(inchange.ok, true);
});

test("la position GPS donne une adresse française", async () => {
  const appel = async () =>
    new Response(
      JSON.stringify({
        features: [{ properties: { label: "19 Avenue Anatole France, 93600 Aulnay-sous-Bois, France" } }],
      }),
      { status: 200 },
    );
  const resultat = await distance.adresseDepuisPosition(48.938, 2.494, "cle-carte", appel);
  assert.equal(resultat.ok, true);
  assert.match(resultat.adresse, /Aulnay/);
  const sansCle = await distance.adresseDepuisPosition(48.938, 2.494, "");
  assert.equal(sansCle.ok, false);
});

test("les créneaux sont actifs par défaut", () => {
  assert.equal(service.reglagesParDefaut().creneaux.actif, true);
});

test("un avis du site reste hors ligne tant qu'il n'est pas publié", async () => {
  const avis = await serveur.ssrLoadModule("/src/donnees/avisPublique.ts");
  const source = await serveur.ssrLoadModule("/src/donnees/avis.ts");
  assert.equal(avis.publierAvis(null).length, source.reviews.length);
  assert.equal(avis.ajouterAvis(null, { author: "A", text: "Trop court", rating: 5 }).ok, false);
  const ajoute = avis.ajouterAvis(null, { author: "Awa", text: "Le thieb était généreux et chaud.", rating: 5 });
  assert.equal(ajoute.ok, true);
  assert.equal(avis.publierAvis(ajoute.depot).some((item) => item.author === "Awa"), false);
  const publie = avis.decider(ajoute.depot, ajoute.depot.recus[0].id, "publier");
  assert.equal(avis.publierAvis(publie).some((item) => item.author === "Awa"), true);
  const retire = avis.decider(publie, "amouna", "retirer");
  assert.equal(avis.publierAvis(retire).some((item) => item.id === "amouna"), false);
  assert.equal(source.reviews[0].id, "amouna");
});
