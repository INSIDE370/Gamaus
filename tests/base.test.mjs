import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { depotCommandes, depotReglages, depotReservations, depotUtilisateurs } from "../src/serveur/baseDonnees.mjs";

const fichier = path.join(mkdtempSync(path.join(tmpdir(), "gamaus-db-")), "gamaus.db");
const options = { migrer: false };

test("une commande survit à la relecture", async () => {
  const depot = depotCommandes(fichier, options);
  await depot.ecrire("cle-1", {
    cle: "cle-1",
    numero: "GM-TEST0001",
    restaurantId: "drancy",
    statut: "recue",
    payee: false,
    creeLe: "2026-10-30T12:00:00.000Z",
  });
  const relue = await depot.lire("cle-1");
  assert.equal(relue.numero, "GM-TEST0001");
  assert.equal((await depot.lister()).length, 1);
  assert.equal(await depot.lire("absente"), null);
});

test("les comptes et les réglages sont dans la même base", async () => {
  await depotUtilisateurs(fichier, options).ecrire([{ id: "u1", email: "a@exemple.fr", role: "owner" }]);
  const comptes = await depotUtilisateurs(fichier, options).lire();
  assert.equal(comptes[0].email, "a@exemple.fr");
  await depotReglages(fichier, options).ecrireReglages({ livraison: { mode: "aucun" } });
  const reglages = await depotReglages(fichier, options).lireReglages();
  assert.equal(reglages.livraison.mode, "aucun");
});

test("deux réservations du même créneau, une seule passe", async () => {
  const depot = depotReservations(fichier, options);
  const etat = await depot.lire();
  const premiere = depot.ecrire({ prises: { "drancy|2026-10-30 12:00": ["a"] } }, etat.etag);
  const seconde = depot.ecrire({ prises: { "drancy|2026-10-30 12:00": ["b"] } }, etat.etag);
  const resultats = await Promise.all([premiere, seconde]);
  assert.equal(resultats.filter(Boolean).length, 1);
  const apres = await depot.lire();
  assert.equal(Object.values(apres.prises)[0].length, 1);
});
