import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { defineConfig, loadEnv, type ViteDevServer } from "vite";
import { depotAvis, depotCarte, depotCommandes, depotFidelite, depotLieux, depotReglages, depotReservations, depotUtilisateurs } from "./src/serveur/baseDonnees.mjs";

// Le serveur Vite reproduit les routes Netlify en local avec les mêmes services
// métier, mais en s'appuyant sur le dépôt SQLite de développement.
let filePromise = Promise.resolve();

function enFile<T>(tache: () => Promise<T>) {
  const resultat = filePromise.then(tache, tache);
  filePromise = resultat.then(
    () => undefined,
    () => undefined,
  );
  return resultat;
}

function depotFichier() {
  return depotCommandes();
}

function enTetes(requete: IncomingMessage) {
  // Seuls les en-têtes utiles aux sessions et à Stripe sont transférés vers Request.
  const headers = new Headers();
  if (typeof requete.headers.cookie === "string") headers.set("cookie", requete.headers.cookie);
  const type = requete.headers["content-type"];
  if (typeof type === "string") headers.set("content-type", type);
  const proto = requete.headers["x-forwarded-proto"];
  if (typeof proto === "string") headers.set("x-forwarded-proto", proto);
  const signature = requete.headers["stripe-signature"];
  if (typeof signature === "string") headers.set("stripe-signature", signature);
  return headers;
}

function lireCorps(requete: IncomingMessage) {
  if (requete.method === "GET" || requete.method === "HEAD" || requete.readableEnded) return Promise.resolve(Buffer.alloc(0));
  return new Promise<Buffer>((resolve, reject) => {
    const morceaux: Buffer[] = [];
    let fini = false;
    const fin = () => {
      if (fini) return;
      fini = true;
      clearTimeout(delai);
      resolve(Buffer.concat(morceaux));
    };
    const delai = setTimeout(fin, 8000);
    requete.on("data", (morceau: Buffer) => morceaux.push(Buffer.from(morceau)));
    requete.on("end", fin);
    requete.on("aborted", fin);
    requete.on("close", fin);
    requete.on("error", (erreur) => {
      if (fini) return;
      fini = true;
      clearTimeout(delai);
      reject(erreur);
    });
  });
}

async function copierReponse(reponse: ServerResponse, resultat: Response) {
  reponse.statusCode = resultat.status;
  resultat.headers.forEach((valeur, cle) => {
    if (cle.toLowerCase() === "set-cookie") return;
    reponse.setHeader(cle, valeur);
  });
  const cookies = typeof resultat.headers.getSetCookie === "function" ? resultat.headers.getSetCookie() : [];
  if (cookies.length > 0) reponse.setHeader("set-cookie", cookies);
  reponse.end(await resultat.text());
}

function terminer(reponse: ServerResponse, statut: number, message: string) {
  if (reponse.writableEnded) return;
  reponse.statusCode = statut;
  reponse.setHeader("content-type", "application/json; charset=utf-8");
  reponse.end(JSON.stringify({ message }));
}

async function contexteService(serveur: ViteDevServer) {
  const { lireReglages } = (await serveur.ssrLoadModule("/src/serveur/serviceRestaurant.ts")) as { lireReglages: (brut: unknown) => unknown };
  const { publierCarte } = (await serveur.ssrLoadModule("/src/donnees/cartePublique.ts")) as { publierCarte: (brut: unknown) => unknown[] };
  const { publierLieux } = (await serveur.ssrLoadModule("/src/donnees/lieuxPublique.ts")) as {
    publierLieux: (brut: unknown) => { id: string; street: string; postalCode: string; city: string }[];
  };
  const lieux = publierLieux(await depotLieux().lire());
  const { distanceOpenRoute } = (await serveur.ssrLoadModule("/src/serveur/distance.ts")) as {
    distanceOpenRoute: (origine: string, destination: string, cle: string) => Promise<{ ok: true; km: number } | { ok: false }>;
  };
  return {
    reglages: lireReglages(await depotReglages().lireReglages()),
    catalogue: publierCarte(await depotCarte().lire()),
    lieux,
    reservations: depotReservations(),
    fidelite: depotFidelite(),
    kilometres: async (adresse: string, restaurantId: string) => {
      const lieu = lieux.find((spot) => spot.id === restaurantId);
      if (!lieu) return null;
      const distance = await distanceOpenRoute(`${lieu.street}, ${lieu.postalCode} ${lieu.city}`, adresse, process.env.CARTE_API_CLE ?? "");
      return distance.ok ? distance.km : null;
    },
  };
}

async function rembourserStripe(commande: { payee?: boolean; stripeSessionId?: string; reglement?: string }) {
  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  if (!commande.payee || !commande.stripeSessionId || commande.reglement === "especes" || !secret.startsWith("sk_test_")) {
    return { ok: false as const, message: "Cette commande ne se rembourse pas ici." };
  }
  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(secret);
  const session = await stripe.checkout.sessions.retrieve(commande.stripeSessionId);
  const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!intent) return { ok: false as const, message: "Stripe n'a pas de paiement à rembourser." };
  const remboursement = await stripe.refunds.create({ payment_intent: intent }, { idempotencyKey: `remboursement:${commande.stripeSessionId}` });
  if (remboursement.status !== "succeeded" && remboursement.status !== "pending") {
    return { ok: false as const, message: "Le remboursement n'est pas confirmé." };
  }
  return { ok: true as const, id: remboursement.id };
}

function apiLocale(serveur: ViteDevServer) {
  // Ces middlewares gardent le développement local aligné sur les fonctions Netlify ;
  // ils ne font que convertir les requêtes Node vers les handlers Web standard.
  serveur.middlewares.use("/api/commande", (requete, reponse) => {
    if (requete.method !== "POST") {
      terminer(reponse, 405, "Méthode refusée.");
      return;
    }
    void enFile(async () => {
      const { enregistrerCommande } = (await serveur.ssrLoadModule("/src/serveur/enregistrerCommande.ts")) as {
        enregistrerCommande: (
          demande: unknown,
          depot: { lire: (cle: string) => Promise<unknown>; ecrire: (cle: string, commande: unknown) => Promise<void> },
          service?: unknown,
        ) => Promise<{ statut: number; corps: unknown }>;
      };
      const depot = depotFichier();
      let demande: unknown;
      try {
        demande = JSON.parse((await lireCorps(requete)).toString("utf8"));
      } catch {
        terminer(reponse, 400, "La commande est illisible.");
        return;
      }
      const resultat = await enregistrerCommande(demande, { lire: depot.lire, ecrire: depot.ecrire }, await contexteService(serveur));
      reponse.statusCode = resultat.statut;
      reponse.setHeader("content-type", "application/json; charset=utf-8");
      reponse.end(JSON.stringify(resultat.corps));
    }).catch(() => terminer(reponse, 500, "La commande n'a pas pu être enregistrée."));
  });

  serveur.middlewares.use("/api/facture", (requete, reponse) => {
    if (requete.method !== "GET") {
      terminer(reponse, 405, "Méthode refusée.");
      return;
    }
    void enFile(async () => {
      const { lireFacture } = (await serveur.ssrLoadModule("/src/serveur/enregistrerCommande.ts")) as {
        lireFacture: (cle: string, depot: ReturnType<typeof depotFichier>) => Promise<{ statut: number; corps: unknown }>;
      };
      const cle = (requete.url ?? "").split("?")[0]?.split("/").filter(Boolean).at(-1) ?? "";
      const resultat = await lireFacture(cle, depotFichier());
      reponse.statusCode = resultat.statut;
      reponse.setHeader("content-type", "application/json; charset=utf-8");
      reponse.setHeader("cache-control", "no-store");
      reponse.end(JSON.stringify(resultat.corps));
    }).catch(() => terminer(reponse, 500, "La facture n'a pas pu être lue."));
  });

  serveur.middlewares.use("/api/cuisine", (requete, reponse) => {
    void enFile(async () => {
      const { repondreCuisine } = (await serveur.ssrLoadModule("/src/serveur/cuisine.ts")) as {
        repondreCuisine: (
          demande: Request,
          depot: ReturnType<typeof depotFichier>,
          code?: string,
          reservations?: ReturnType<typeof depotReservations>,
          fidelite?: ReturnType<typeof depotFidelite>,
        ) => Promise<Response>;
      };
      const corps = await lireCorps(requete);
      if (corps.length > 8_000) {
        terminer(reponse, 413, "La demande est trop longue.");
        return;
      }
      const methode = requete.method ?? "GET";
      const chemin = requete.url ?? "/";
      const demande = new Request(`http://127.0.0.1${chemin.startsWith("/") ? chemin : `/${chemin}`}`, {
        method: methode,
        headers: enTetes(requete),
        body: methode === "GET" || methode === "HEAD" ? undefined : new Uint8Array(corps),
      });
      await copierReponse(
        reponse,
        await repondreCuisine(demande, depotFichier(), process.env.CUISINE_CODE ?? "", depotReservations(), depotFidelite()),
      );
    }).catch(() => terminer(reponse, 500, "L'écran cuisine n'a pas répondu."));
  });

  serveur.middlewares.use("/api/carte", (requete, reponse) => {
    if (requete.method !== "GET") {
      terminer(reponse, 405, "Méthode refusée.");
      return;
    }
    void enFile(async () => {
      const { publierCarte, publierCategories } = (await serveur.ssrLoadModule("/src/donnees/cartePublique.ts")) as {
        publierCarte: (brut: unknown) => unknown[];
        publierCategories: (brut: unknown) => unknown[];
      };
      const { publierLieux } = (await serveur.ssrLoadModule("/src/donnees/lieuxPublique.ts")) as { publierLieux: (brut: unknown) => unknown[] };
      const brut = await depotCarte().lire();
      reponse.statusCode = 200;
      reponse.setHeader("content-type", "application/json; charset=utf-8");
      reponse.setHeader("cache-control", "no-store");
      reponse.end(JSON.stringify({ produits: publierCarte(brut), categories: publierCategories(brut), lieux: publierLieux(await depotLieux().lire()) }));
    }).catch(() => terminer(reponse, 500, "La carte n'a pas pu être lue."));
  });

  serveur.middlewares.use("/api/avis", (requete, reponse) => {
    void enFile(async () => {
      const { repondreAvis } = (await serveur.ssrLoadModule("/src/serveur/repondreAvis.ts")) as {
        repondreAvis: (demande: Request, lire: () => Promise<unknown>, ecrire: (corps: unknown) => Promise<void>) => Promise<Response>;
      };
      const corps = await lireCorps(requete);
      if (corps.length > 4_000) {
        terminer(reponse, 413, "La demande est trop longue.");
        return;
      }
      const methode = requete.method ?? "GET";
      const chemin = requete.url ?? "/";
      const demande = new Request(`http://127.0.0.1${chemin.startsWith("/") ? chemin : `/${chemin}`}`, {
        method: methode,
        headers: enTetes(requete),
        body: methode === "GET" || methode === "HEAD" ? undefined : new Uint8Array(corps),
      });
      const depot = depotAvis();
      await copierReponse(reponse, await repondreAvis(demande, depot.lire, depot.ecrire));
    }).catch(() => terminer(reponse, 500, "Les avis n'ont pas répondu."));
  });

  serveur.middlewares.use("/api/service", (requete, reponse) => {
    void enFile(async () => {
      const { repondreService } = (await serveur.ssrLoadModule("/src/serveur/repondreService.ts")) as {
        repondreService: (demande: Request, lire: () => Promise<unknown>, reservations: ReturnType<typeof depotReservations>, cleCarte?: string, lieux?: unknown[]) => Promise<Response>;
      };
      const corps = await lireCorps(requete);
      if (corps.length > 8_000) {
        terminer(reponse, 413, "La demande est trop longue.");
        return;
      }
      const methode = requete.method ?? "GET";
      const chemin = requete.url ?? "/";
      const demande = new Request(`http://127.0.0.1${chemin.startsWith("/") ? chemin : `/${chemin}`}`, {
        method: methode,
        headers: enTetes(requete),
        body: methode === "GET" || methode === "HEAD" ? undefined : new Uint8Array(corps),
      });
      const { publierLieux } = (await serveur.ssrLoadModule("/src/donnees/lieuxPublique.ts")) as { publierLieux: (brut: unknown) => unknown[] };
      await copierReponse(reponse, await repondreService(demande, depotReglages().lireReglages, depotReservations(), process.env.CARTE_API_CLE ?? "", publierLieux(await depotLieux().lire())));
    }).catch(() => terminer(reponse, 500, "Le service n'a pas répondu."));
  });

  serveur.middlewares.use("/api/admin", (requete, reponse) => {
    void enFile(async () => {
      const { repondreAdmin } = (await serveur.ssrLoadModule("/src/serveur/admin.ts")) as {
        repondreAdmin: (
          demande: Request,
          commandes: ReturnType<typeof depotFichier>,
          utilisateurs: ReturnType<typeof depotUtilisateurs>,
          acces: { email: string; motDePasse: string; secret: string },
          service?: unknown,
        ) => Promise<Response>;
      };
      const corps = await lireCorps(requete);
      if (corps.length > 8_000) {
        terminer(reponse, 413, "La demande est trop longue.");
        return;
      }
      const methode = requete.method ?? "GET";
      const chemin = requete.url ?? "/";
      const demande = new Request(`http://127.0.0.1${chemin.startsWith("/") ? chemin : `/${chemin}`}`, {
        method: methode,
        headers: enTetes(requete),
        body: methode === "GET" || methode === "HEAD" ? undefined : new Uint8Array(corps),
      });
      await copierReponse(
        reponse,
        await repondreAdmin(demande, depotFichier(), depotUtilisateurs(), {
          email: process.env.ADMIN_EMAIL ?? "",
          motDePasse: process.env.ADMIN_PASSWORD ?? "",
          secret: process.env.ADMIN_SECRET ?? "",
        }, {
          ...depotReglages(),
          reservations: depotReservations(),
          uber: {
            clientId: process.env.UBER_CLIENT_ID ?? "",
            clientSecret: process.env.UBER_CLIENT_SECRET ?? "",
            customerId: process.env.UBER_CUSTOMER_ID ?? "",
          },
          rembourser: (commande: { payee?: boolean; stripeSessionId?: string; reglement?: string }) => rembourserStripe(commande),
          lireCarte: depotCarte().lire,
          ecrireCarte: depotCarte().ecrire,
          lireLieux: depotLieux().lire,
          ecrireLieux: depotLieux().ecrire,
          lireAvis: depotAvis().lire,
          ecrireAvis: depotAvis().ecrire,
          lireFidelite: depotFidelite().lire,
          ecrireFidelite: depotFidelite().ecrire,
        }),
      );
    }).catch(() => terminer(reponse, 500, "L'administration n'a pas répondu."));
  });

  serveur.middlewares.use("/api/fidelite", (requete, reponse) => {
    void enFile(async () => {
      const { repondreFidelite } = (await serveur.ssrLoadModule("/src/serveur/repondreFidelite.ts")) as {
        repondreFidelite: (demande: Request, depot: ReturnType<typeof depotFidelite>, lire: () => Promise<unknown>) => Promise<Response>;
      };
      const corps = await lireCorps(requete);
      if (corps.length > 8_000) {
        terminer(reponse, 413, "La demande est trop longue.");
        return;
      }
      const methode = requete.method ?? "GET";
      const chemin = requete.url ?? "/";
      const demande = new Request(`http://127.0.0.1${chemin.startsWith("/") ? chemin : `/${chemin}`}`, {
        method: methode,
        headers: enTetes(requete),
        body: methode === "GET" || methode === "HEAD" ? undefined : new Uint8Array(corps),
      });
      await copierReponse(reponse, await repondreFidelite(demande, depotFidelite(), depotReglages().lireReglages));
    }).catch(() => terminer(reponse, 500, "La fidélité n'a pas répondu."));
  });

  serveur.middlewares.use("/api/paiement", (requete, reponse) => {
    void enFile(async () => {
      const { repondrePaiement } = (await serveur.ssrLoadModule("/src/serveur/repondrePaiement.ts")) as {
        repondrePaiement: (
          demande: Request,
          depot: { lire: (cle: string) => Promise<unknown>; ecrire: (cle: string, commande: unknown) => Promise<void> },
          secrets: { secret: string; webhook: string; siteUrl: string },
          service?: unknown,
        ) => Promise<Response>;
      };
      const corps = await lireCorps(requete);
      if (corps.length > 200_000) {
        terminer(reponse, 413, "La demande est trop longue.");
        return;
      }
      const methode = requete.method ?? "GET";
      const chemin = requete.url ?? "/";
      const demande = new Request(`http://127.0.0.1${chemin.startsWith("/") ? chemin : `/${chemin}`}`, {
        method: methode,
        headers: enTetes(requete),
        body: methode === "GET" || methode === "HEAD" ? undefined : new Uint8Array(corps),
      });
      await copierReponse(
        reponse,
        await repondrePaiement(demande, depotFichier(), {
          secret: process.env.STRIPE_SECRET_KEY ?? "",
          webhook: process.env.STRIPE_WEBHOOK_SECRET ?? "",
          siteUrl: process.env.SITE_URL ?? "",
        }, await contexteService(serveur)),
      );
    }).catch(() => terminer(reponse, 500, "Le paiement n'a pas répondu."));
  });
}

function lireFichierEnv() {
  try {
    const valeurs: Record<string, string> = {};
    for (const ligne of readFileSync(path.resolve(".env"), "utf8").split(/\r?\n/)) {
      const propre = ligne.trim();
      if (!propre || propre.startsWith("#")) continue;
      const separateur = propre.indexOf("=");
      if (separateur <= 0) continue;
      valeurs[propre.slice(0, separateur).trim()] = propre.slice(separateur + 1).trim();
    }
    return valeurs;
  } catch {
    return {};
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const fichier = lireFichierEnv();
  if (!process.env.CUISINE_CODE && env.CUISINE_CODE) process.env.CUISINE_CODE = env.CUISINE_CODE;
  if (!process.env.STRIPE_SECRET_KEY && env.STRIPE_SECRET_KEY) process.env.STRIPE_SECRET_KEY = env.STRIPE_SECRET_KEY;
  if (!process.env.STRIPE_WEBHOOK_SECRET && env.STRIPE_WEBHOOK_SECRET) process.env.STRIPE_WEBHOOK_SECRET = env.STRIPE_WEBHOOK_SECRET;
  if (!process.env.SITE_URL && env.SITE_URL) process.env.SITE_URL = env.SITE_URL;
  for (const nom of ["ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_SECRET", "CARTE_API_CLE", "UBER_CLIENT_ID", "UBER_CLIENT_SECRET", "UBER_CUSTOMER_ID"] as const) {
    const valeur = fichier[nom] || env[nom];
    if (valeur) process.env[nom] = valeur;
  }
  return {
    plugins: [react(), tailwindcss(), { name: "api-locale", configureServer: apiLocale }],
    server: {
      allowedHosts: [".trycloudflare.com"],
    },
  };
});
