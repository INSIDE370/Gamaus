import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// Dépôt SQLite utilisé en développement local. Les objets métier restent stockés
// en JSON, avec quelques colonnes dédiées pour les tris et recherches courants.
const bases = new Map();
const files = new Map();

function exclusif(base, tache) {
  // DatabaseSync est synchrone, mais les appels métier sont asynchrones. Cette file
  // évite que deux écritures logiques se chevauchent sur la même base.
  const precedente = files.get(base) ?? Promise.resolve();
  const resultat = precedente.then(tache, tache);
  files.set(
    base,
    resultat.then(
      () => undefined,
      () => undefined,
    ),
  );
  return resultat;
}

function fichierParDefaut() {
  return path.resolve(process.env.GAMAUS_SQLITE || ".donnees/gamaus.db");
}

function lireJson(fichier, sinon) {
  try {
    return JSON.parse(readFileSync(fichier, "utf8"));
  } catch {
    return sinon;
  }
}

function colonnes(commande) {
  const source = commande && typeof commande === "object" ? commande : {};
  return {
    numero: typeof source.numero === "string" ? source.numero : "",
    restaurantId: typeof source.restaurantId === "string" ? source.restaurantId : "",
    statut: typeof source.statut === "string" ? source.statut : "",
    payee: source.payee === true ? 1 : 0,
    creeLe: typeof source.creeLe === "string" ? source.creeLe : "",
  };
}

function importer(base) {
  // Reprise ponctuelle des anciens fichiers JSON. Chaque famille n'est importée
  // que si sa table cible est encore vide.
  const commandes = base.prepare("SELECT COUNT(*) AS n FROM commandes").get();
  if (commandes.n === 0) {
    const depot = lireJson(path.resolve(".commandes/commandes.json"), {});
    const inserer = base.prepare(
      "INSERT INTO commandes (cle, numero, restaurant_id, statut, payee, cree_le, corps) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    for (const [cle, commande] of Object.entries(depot)) {
      if (!commande || typeof commande !== "object") continue;
      const champs = colonnes(commande);
      inserer.run(cle, champs.numero, champs.restaurantId, champs.statut, champs.payee, champs.creeLe, JSON.stringify(commande));
    }
  }

  const comptes = base.prepare("SELECT COUNT(*) AS n FROM utilisateurs").get();
  if (comptes.n === 0) {
    const liste = lireJson(path.resolve(".admin/utilisateurs.json"), []);
    const inserer = base.prepare("INSERT INTO utilisateurs (id, email, corps) VALUES (?, ?, ?)");
    if (Array.isArray(liste)) {
      for (const compte of liste) {
        if (!compte || typeof compte.id !== "string" || typeof compte.email !== "string") continue;
        inserer.run(compte.id, compte.email, JSON.stringify(compte));
      }
    }
  }

  const reglages = base.prepare("SELECT id FROM reglages WHERE id = 'exploitation'").get();
  if (!reglages) {
    const brut = lireJson(path.resolve(".service/reglages.json"), null);
    if (brut && typeof brut === "object") {
      base.prepare("INSERT INTO reglages (id, corps) VALUES ('exploitation', ?)").run(JSON.stringify(brut));
    }
  }

  const reservations = base.prepare("SELECT version, prises FROM reservation_etat WHERE id = 1").get();
  if (reservations.version === 0 && reservations.prises === "{}") {
    const brut = lireJson(path.resolve(".service/reservations.json"), null);
    if (brut && typeof brut === "object" && brut.prises && typeof brut.prises === "object") {
      const version = Number.isInteger(brut.version) ? brut.version : 0;
      base.prepare("UPDATE reservation_etat SET version = ?, prises = ? WHERE id = 1").run(version, JSON.stringify(brut.prises));
    }
  }
}

function ouvrir(fichier, migrer) {
  const cle = path.resolve(fichier);
  const deja = bases.get(cle);
  if (deja) return deja;
  mkdirSync(path.dirname(cle), { recursive: true });
  const base = new DatabaseSync(cle);
  // WAL limite les blocages entre lectures et écritures ; busy_timeout absorbe
  // les petites pointes de concurrence pendant le service.
  base.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS commandes (
      cle TEXT PRIMARY KEY,
      numero TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      statut TEXT NOT NULL,
      payee INTEGER NOT NULL,
      cree_le TEXT NOT NULL,
      corps TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS utilisateurs (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      corps TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reglages (
      id TEXT PRIMARY KEY,
      corps TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reservation_etat (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      version INTEGER NOT NULL,
      prises TEXT NOT NULL
    );
  `);
  if (!base.prepare("SELECT id FROM reservation_etat WHERE id = 1").get()) {
    base.prepare("INSERT INTO reservation_etat (id, version, prises) VALUES (1, 0, '{}')").run();
  }
  if (migrer) importer(base);
  bases.set(cle, base);
  return base;
}

function enregistrerCommande(base, cle, commande) {
  const champs = colonnes(commande);
  base
    .prepare(
      `INSERT INTO commandes (cle, numero, restaurant_id, statut, payee, cree_le, corps)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(cle) DO UPDATE SET
         numero = excluded.numero,
         restaurant_id = excluded.restaurant_id,
         statut = excluded.statut,
         payee = excluded.payee,
         cree_le = excluded.cree_le,
         corps = excluded.corps`,
    )
    .run(cle, champs.numero, champs.restaurantId, champs.statut, champs.payee, champs.creeLe, JSON.stringify(commande));
}

export function depotCommandes(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: (cle) =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT corps FROM commandes WHERE cle = ?").get(cle);
        return ligne ? JSON.parse(ligne.corps) : null;
      }),
    ecrire: (cle, commande) => exclusif(base, async () => enregistrerCommande(base, cle, commande)),
    lister: () => exclusif(base, async () => base.prepare("SELECT corps FROM commandes ORDER BY cree_le").all().map((ligne) => JSON.parse(ligne.corps))),
  };
}

export function depotUtilisateurs(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: () => exclusif(base, async () => base.prepare("SELECT corps FROM utilisateurs ORDER BY email").all().map((ligne) => JSON.parse(ligne.corps))),
    ecrire: (utilisateurs) =>
      exclusif(base, async () => {
        const liste = Array.isArray(utilisateurs) ? utilisateurs : [];
        // Le remplacement de l'équipe doit être atomique : aucun lecteur ne doit
        // observer une liste vidée entre le DELETE et les INSERT.
        base.exec("BEGIN IMMEDIATE");
        try {
          base.exec("DELETE FROM utilisateurs");
          const inserer = base.prepare("INSERT INTO utilisateurs (id, email, corps) VALUES (?, ?, ?)");
          for (const compte of liste) {
            if (!compte || typeof compte.id !== "string" || typeof compte.email !== "string") continue;
            inserer.run(compte.id, compte.email, JSON.stringify(compte));
          }
          base.exec("COMMIT");
        } catch (erreur) {
          base.exec("ROLLBACK");
          throw erreur;
        }
      }),
  };
}

export function depotReglages(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lireReglages: () =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT corps FROM reglages WHERE id = 'exploitation'").get();
        return ligne ? JSON.parse(ligne.corps) : null;
      }),
    ecrireReglages: (reglages) =>
      exclusif(base, async () => {
        base
          .prepare(
            `INSERT INTO reglages (id, corps) VALUES ('exploitation', ?)
             ON CONFLICT(id) DO UPDATE SET corps = excluded.corps`,
          )
          .run(JSON.stringify(reglages));
      }),
  };
}

export function depotCarte(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: () =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT corps FROM reglages WHERE id = 'carte'").get();
        return ligne ? JSON.parse(ligne.corps) : null;
      }),
    ecrire: (corps) =>
      exclusif(base, async () => {
        base
          .prepare(
            `INSERT INTO reglages (id, corps) VALUES ('carte', ?)
             ON CONFLICT(id) DO UPDATE SET corps = excluded.corps`,
          )
          .run(JSON.stringify(corps));
      }),
  };
}

export function depotLieux(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: () =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT corps FROM reglages WHERE id = 'lieux'").get();
        return ligne ? JSON.parse(ligne.corps) : null;
      }),
    ecrire: (corps) =>
      exclusif(base, async () => {
        base
          .prepare(
            `INSERT INTO reglages (id, corps) VALUES ('lieux', ?)
             ON CONFLICT(id) DO UPDATE SET corps = excluded.corps`,
          )
          .run(JSON.stringify(corps));
      }),
  };
}

export function depotAvis(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: () =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT corps FROM reglages WHERE id = 'avis'").get();
        return ligne ? JSON.parse(ligne.corps) : null;
      }),
    ecrire: (corps) =>
      exclusif(base, async () => {
        base
          .prepare(
            `INSERT INTO reglages (id, corps) VALUES ('avis', ?)
             ON CONFLICT(id) DO UPDATE SET corps = excluded.corps`,
          )
          .run(JSON.stringify(corps));
      }),
  };
}

export function depotFidelite(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: () =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT corps FROM reglages WHERE id = 'fidelite'").get();
        return ligne ? JSON.parse(ligne.corps) : null;
      }),
    ecrire: (corps) =>
      exclusif(base, async () => {
        base
          .prepare(
            `INSERT INTO reglages (id, corps) VALUES ('fidelite', ?)
             ON CONFLICT(id) DO UPDATE SET corps = excluded.corps`,
          )
          .run(JSON.stringify(corps));
      }),
  };
}

export function depotReservations(fichier = fichierParDefaut(), options = {}) {
  const base = ouvrir(fichier, options.migrer !== false);
  return {
    lire: () =>
      exclusif(base, async () => {
        const ligne = base.prepare("SELECT version, prises FROM reservation_etat WHERE id = 1").get();
        const prises = JSON.parse(ligne.prises);
        return { etag: String(ligne.version), prises: prises && typeof prises === "object" ? prises : {} };
      }),
    ecrire: (etat, seulementSi) =>
      exclusif(base, async () => {
        // La version joue le rôle d'ETag local. Si elle a changé depuis la lecture,
        // le créneau est relu puis retenté par la couche service.
        base.exec("BEGIN IMMEDIATE");
        try {
          const ligne = base.prepare("SELECT version FROM reservation_etat WHERE id = 1").get();
          if (String(ligne.version) !== String(seulementSi)) {
            base.exec("ROLLBACK");
            return false;
          }
          base.prepare("UPDATE reservation_etat SET version = ?, prises = ? WHERE id = 1").run(ligne.version + 1, JSON.stringify(etat.prises));
          base.exec("COMMIT");
          return true;
        } catch (erreur) {
          base.exec("ROLLBACK");
          throw erreur;
        }
      }),
  };
}

export function baseExiste(fichier = fichierParDefaut()) {
  return existsSync(path.resolve(fichier));
}
