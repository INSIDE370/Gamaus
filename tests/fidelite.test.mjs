import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

const serveur = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: "custom", logLevel: "error" });
test.after(async () => {
  await serveur.close();
});

const fidelite = await serveur.ssrLoadModule("/src/serveur/fideliteComptes.ts");
const donnees = await serveur.ssrLoadModule("/src/donnees/fidelite.ts");

test("crédite une commande payée une seule fois", () => {
  const stock = fidelite.stockVide();
  const programme = donnees.programmeParDefaut;
  const commande = {
    numero: "GM-TEST",
    cle: "11111111-1111-1111-1111-111111111111",
    statut: "recue",
    payee: true,
    paiement: "paye",
    restaurantId: "aulnay-sous-bois",
    restaurant: "Aulnay",
    fulfillment: "emporter",
    reglement: "en_ligne",
    nom: "Ada",
    telephone: "06 12 34 56 78",
    adresse: null,
    creneauSouhaite: null,
    creneauConfirme: false,
    lines: [],
    sousTotal: 20,
    remise: 0,
    total: 20,
    creeLe: new Date().toISOString(),
  };
  const premier = fidelite.crediterCommande(stock, programme, commande);
  assert.equal(premier.ok, true);
  assert.equal(premier.points, 20 * programme.pointsParEuro + programme.bonusEnLigne);
  const second = fidelite.crediterCommande(stock, programme, commande);
  assert.equal(second.ok, false);
});

test("refuse une récompense si solde insuffisant", () => {
  const stock = fidelite.stockVide();
  fidelite.activerCompte(stock, "0612345678", "Ada");
  const resultat = fidelite.utiliserRecompense(stock, donnees.programmeParDefaut, "0612345678", "palier-1");
  assert.equal(resultat.ok, false);
});

test("calcule les points attendus hors frais", () => {
  const programme = { ...donnees.programmeParDefaut, exclureFraisLivraison: true, minimumCommande: 10 };
  assert.equal(donnees.pointsAttendus(12, 3, programme, false), 12);
  assert.equal(donnees.pointsAttendus(8, 3, programme, false), 0);
  assert.equal(donnees.pointsAttendus(12, 3, programme, true), 12 + programme.bonusEnLigne);
});

test("expire les points plus vieux que le délai FIFO", () => {
  const stock = fidelite.stockVide();
  const active = fidelite.activerCompte(stock, "0612345678", "Ada");
  assert.equal(active.ok, true);
  const compte = active.compte;
  const vieux = new Date(Date.now() - 40 * 86_400_000).toISOString();
  compte.mouvements.push({
    id: "m1",
    le: vieux,
    delta: 30,
    soldeAvant: 0,
    soldeApres: 30,
    motif: "commande",
    detail: "Ancien crédit",
    ref: "ancien",
  });
  compte.points = 30;
  const programme = { ...donnees.programmeParDefaut, expirationJours: 30 };
  assert.equal(fidelite.expirerPointsCompte(compte, programme.expirationJours), true);
  assert.equal(compte.points, 0);
  assert.equal(compte.mouvements.at(-1)?.motif, "expiration");
});

test("ajoute une ligne produit offerte sur la commande", () => {
  const programme = {
    ...donnees.programmeParDefaut,
    recompenses: [{ id: "r1", points: 50, nom: "Dessert", detail: "Offert", productId: "tiramisu", actif: true }],
  };
  const commande = {
    numero: "GM-X",
    cle: "22222222-2222-2222-2222-222222222222",
    statut: "recue",
    payee: false,
    paiement: "aucun",
    restaurantId: "aulnay-sous-bois",
    restaurant: "Aulnay",
    fulfillment: "emporter",
    reglement: "especes",
    nom: "Ada",
    telephone: "0612345678",
    adresse: null,
    creneauSouhaite: null,
    creneauConfirme: false,
    lines: [{ productId: "demi-poulet", nom: "1/2 poulet", quantity: 1, prixUnitaire: 7, options: [] }],
    sousTotal: 7,
    remise: 0,
    total: 7,
    creeLe: new Date().toISOString(),
    fidelite: { recompenseId: "r1" },
  };
  const resultat = fidelite.enrichirRecompenseCommande(commande, programme);
  assert.equal(resultat.ok, true);
  assert.equal(resultat.commande.lines.length, 2);
  assert.equal(resultat.commande.lines[1].offert, true);
  assert.equal(resultat.commande.lines[1].prixUnitaire, 0);
  assert.match(resultat.commande.lines[1].nom, /offert/i);
});

test("restaure la récompense à l'annulation", () => {
  const stock = fidelite.stockVide();
  fidelite.activerCompte(stock, "0612345678", "Ada");
  const compte = stock.comptes[0];
  compte.points = 80;
  compte.mouvements.push({
    id: "c1",
    le: new Date().toISOString(),
    delta: 80,
    soldeAvant: 0,
    soldeApres: 80,
    motif: "commande",
    detail: "Crédit",
    ref: "commande:33333333-3333-3333-3333-333333333333:credit",
    commandeCle: "33333333-3333-3333-3333-333333333333",
  });
  const usage = fidelite.utiliserRecompense(
    stock,
    donnees.programmeParDefaut,
    "0612345678",
    "palier-1",
    "33333333-3333-3333-3333-333333333333",
  );
  assert.equal(usage.ok, true);
  const apresDebit = compte.points;
  const commande = {
    numero: "GM-Y",
    cle: "33333333-3333-3333-3333-333333333333",
    telephone: "0612345678",
    rembourse: false,
    fidelite: { recompenseId: "palier-1", recompenseNom: usage.recompense.nom, pointsUtilises: usage.recompense.points },
  };
  const restore = fidelite.restaurerRecompenseCommande(stock, commande);
  assert.equal(restore.ok, true);
  assert.equal(compte.points, apresDebit + usage.recompense.points);
});
