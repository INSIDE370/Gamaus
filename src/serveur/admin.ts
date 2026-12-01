// API centrale du back-office : sessions, commandes, équipe et réglages.
import { lireOrdre, lireRetouche, lireStock, publierCarte, publierCategories } from "../donnees/cartePublique";
import { classer, decider } from "../donnees/avisPublique";
import { lireFiche, lireFiches, publierLieux } from "../donnees/lieuxPublique";
import { getSpot } from "../donnees/lieux";
import { statutsCommande, type CommandeEnregistree, type StatutCommande } from "../outils/calculCommande";
import { calculerVue, filtrerListe, periodeDe, resume } from "./chiffresAdmin";
import { statutCuisine } from "./reglesPaiement";
import {
  ajusterAdmin,
  appliquerExpirationDepot,
  chercherComptes,
  publierCompte,
  statsFidelite,
  synchroniserAnnulationFidelite,
  synchroniserCommandePayee,
  telephoneFidelite,
  type DepotFidelite,
} from "./fideliteComptes";
import { encaisserEspeces, libererCreneau, lireReglages, noterNotification, noterRemboursement, reglagesParDefaut, type DepotReservations, type ReglagesService } from "./serviceRestaurant";
import { creerLivraisonUber, uberOuvert, type AccesUber } from "./uberDirect";

const NOM_COOKIE = "gamaus_admin";
const DUREE_MS = 12 * 60 * 60 * 1000;
const DUREE_S = DUREE_MS / 1000;
const ITERATIONS = 120_000;
const TAILLE_PAGE = 20;

export type RoleAdmin = "owner" | "admin" | "manager" | "staff";

export type UtilisateurAdmin = {
  id: string;
  email: string;
  nom: string;
  role: RoleAdmin;
  restaurants: string[] | null;
  actif: boolean;
  sel: string;
  empreinte: string;
};

export type DepotCommandes = {
  lister: () => Promise<unknown[]>;
  lire: (cle: string) => Promise<CommandeEnregistree | null>;
  ecrire: (cle: string, commande: CommandeEnregistree) => Promise<void>;
};

export type DepotUtilisateurs = {
  lire: () => Promise<unknown>;
  ecrire: (utilisateurs: UtilisateurAdmin[]) => Promise<void>;
};

export type AccesAdmin = { email: string; motDePasse: string; secret: string };

const roles: RoleAdmin[] = ["owner", "admin", "manager", "staff"];

function estRole(valeur: unknown): valeur is RoleAdmin {
  return typeof valeur === "string" && (roles as string[]).includes(valeur);
}

function estUtilisateur(valeur: unknown): valeur is UtilisateurAdmin {
  if (!valeur || typeof valeur !== "object") return false;
  const compte = valeur as UtilisateurAdmin;
  return typeof compte.id === "string" && typeof compte.email === "string" && estRole(compte.role) && typeof compte.sel === "string" && typeof compte.empreinte === "string" && typeof compte.actif === "boolean";
}

function estCommande(valeur: unknown): valeur is CommandeEnregistree {
  if (!valeur || typeof valeur !== "object") return false;
  const commande = valeur as CommandeEnregistree;
  return typeof commande.cle === "string" && typeof commande.numero === "string" && typeof commande.creeLe === "string" && typeof commande.restaurantId === "string";
}

function estStatut(valeur: unknown): valeur is StatutCommande {
  return typeof valeur === "string" && (statutsCommande as readonly string[]).includes(valeur);
}

function versBase64Url(octets: Uint8Array) {
  let texte = "";
  for (const octet of octets) texte += String.fromCharCode(octet);
  return btoa(texte).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function depuisBase64Url(valeur: string) {
  const complete = valeur.replaceAll("-", "+").replaceAll("_", "/");
  const pad = complete.length % 4 === 0 ? "" : "=".repeat(4 - (complete.length % 4));
  const binaire = atob(complete + pad);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i += 1) octets[i] = binaire.charCodeAt(i);
  return octets;
}

function octetsEgaux(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function tampon(octets: Uint8Array) {
  const copie = new ArrayBuffer(octets.byteLength);
  new Uint8Array(copie).set(octets);
  return copie;
}

async function hasherMot(mot: string, sel: Uint8Array) {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(mot), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: tampon(sel), iterations: ITERATIONS }, cle, 256));
}

async function signer(secret: string, corps: string) {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return versBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(corps))));
}

function emailValide(valeur: string) {
  const email = valeur.trim().toLowerCase();
  if (email.length < 6 || email.length > 120 || !email.includes("@") || email.startsWith("@") || email.endsWith("@")) return null;
  return email;
}

function accesOuvert(acces: AccesAdmin) {
  const email = emailValide(acces.email);
  const motDePasse = acces.motDePasse.trim();
  const secret = acces.secret.trim();
  if (!email || motDePasse.length < 8 || motDePasse.length > 200 || secret.length < 16 || secret.length > 200) return null;
  return { email, motDePasse, secret };
}

function lireCookie(entete: string | null) {
  if (!entete) return "";
  for (const part of entete.split(";")) {
    const [cle, ...reste] = part.trim().split("=");
    if (cle === NOM_COOKIE) return decodeURIComponent(reste.join("="));
  }
  return "";
}

function https(requete: Request) {
  return new URL(requete.url).protocol === "https:" || requete.headers.get("x-forwarded-proto") === "https";
}

function cookieSession(jeton: string, securise: boolean, maxAge: number) {
  const valeur = maxAge > 0 ? encodeURIComponent(jeton) : "";
  return `${NOM_COOKIE}=${valeur}; HttpOnly; Path=/api/admin; Max-Age=${maxAge}; SameSite=Strict${securise ? "; Secure" : ""}`;
}

function reponseJson(corps: unknown, statut: number, cookie?: string) {
  const headers = new Headers({ "cache-control": "no-store", "x-robots-tag": "noindex" });
  if (cookie) headers.append("set-cookie", cookie);
  return Response.json(corps, { status: statut, headers });
}

function fermee() {
  return reponseJson({ message: "L'administration n'est pas ouverte." }, 503);
}

function refusee() {
  return reponseJson({ message: "La session n'est pas ouverte." }, 401);
}

function chiffresVisibles(role: RoleAdmin) {
  return role === "owner" || role === "admin" || role === "manager";
}

function portee(utilisateur: UtilisateurAdmin, commandes: CommandeEnregistree[]) {
  if (utilisateur.role === "owner" || utilisateur.role === "admin") return commandes;
  const ids = new Set(utilisateur.restaurants ?? []);
  return commandes.filter((commande) => ids.has(commande.restaurantId));
}

async function lireUtilisateurs(depot: DepotUtilisateurs) {
  const brut = await depot.lire();
  if (!Array.isArray(brut)) return [];
  return brut.filter(estUtilisateur);
}

async function sessionDe(jeton: string, secret: string, depot: DepotUtilisateurs) {
  if (!jeton || jeton.length > 800) return null;
  const point = jeton.lastIndexOf(".");
  if (point <= 0) return null;
  try {
    const corps = jeton.slice(0, point);
    const signature = depuisBase64Url(jeton.slice(point + 1));
    const attendue = depuisBase64Url(await signer(secret, corps));
    if (!octetsEgaux(signature, attendue)) return null;
    const data = JSON.parse(new TextDecoder().decode(depuisBase64Url(corps))) as { id?: unknown; exp?: unknown };
    if (typeof data.id !== "string" || typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    const utilisateur = (await lireUtilisateurs(depot)).find((compte) => compte.id === data.id && compte.actif);
    return utilisateur ?? null;
  } catch {
    return null;
  }
}

async function ouvrirSession(utilisateur: UtilisateurAdmin, secret: string, securise: boolean) {
  const corps = versBase64Url(new TextEncoder().encode(JSON.stringify({ id: utilisateur.id, exp: Date.now() + DUREE_MS })));
  const jeton = `${corps}.${await signer(secret, corps)}`;
  return cookieSession(jeton, securise, DUREE_S);
}

function comptePublic(compte: UtilisateurAdmin) {
  return {
    id: compte.id,
    email: compte.email,
    nom: compte.nom,
    role: compte.role,
    restaurants: compte.restaurants,
    actif: compte.actif,
  };
}

function lieuxChoisis(brut: unknown) {
  if (!Array.isArray(brut)) return null;
  const ids = [...new Set(brut.filter((id): id is string => typeof id === "string" && Boolean(getSpot(id))))];
  return ids.length > 0 ? ids : null;
}

function proprietairesActifs(liste: UtilisateurAdmin[]) {
  return liste.filter((compte) => compte.role === "owner" && compte.actif).length;
}

export async function modifierEquipe(liste: UtilisateurAdmin[], acteur: UtilisateurAdmin, demande: unknown) {
  if (acteur.role !== "owner" && acteur.role !== "admin") {
    return { ok: false as const, message: "Cette rubrique est réservée au propriétaire." };
  }
  if (!demande || typeof demande !== "object") return { ok: false as const, message: "La demande est illisible." };
  const source = demande as { action?: unknown; id?: unknown; email?: unknown; nom?: unknown; motDePasse?: unknown; role?: unknown; restaurants?: unknown; actif?: unknown };
  const action = source.action;
  if (action !== "creer" && action !== "modifier" && action !== "supprimer") {
    return { ok: false as const, message: "Cette action n'existe pas." };
  }
  const id = typeof source.id === "string" ? source.id : "";
  const actuel = liste.find((compte) => compte.id === id);
  if (action !== "creer" && !actuel) return { ok: false as const, message: "Ce compte est introuvable." };
  if (actuel?.role === "owner" && acteur.role !== "owner") {
    return { ok: false as const, message: "Seul un propriétaire modifie un propriétaire." };
  }
  if (action === "supprimer") {
    if (actuel?.id === acteur.id) return { ok: false as const, message: "Tu ne peux pas retirer ton propre compte." };
    const suivante = liste.filter((compte) => compte.id !== id);
    if (proprietairesActifs(suivante) < 1) return { ok: false as const, message: "Le dernier propriétaire reste actif." };
    return { ok: true as const, liste: suivante };
  }
  const email = typeof source.email === "string" ? emailValide(source.email) : null;
  const nom = typeof source.nom === "string" ? source.nom.trim().replace(/\s+/g, " ") : "";
  const motDePasse = typeof source.motDePasse === "string" ? source.motDePasse.trim() : "";
  if (!email) return { ok: false as const, message: "Cet e-mail n'est pas valable." };
  if (nom.length < 2 || nom.length > 60) return { ok: false as const, message: "Le nom doit faire entre 2 et 60 caractères." };
  if (!estRole(source.role)) return { ok: false as const, message: "Ce rôle n'existe pas." };
  if (source.role === "owner" && acteur.role !== "owner") {
    return { ok: false as const, message: "Seul un propriétaire crée un propriétaire." };
  }
  if (liste.some((compte) => compte.email === email && compte.id !== actuel?.id)) {
    return { ok: false as const, message: "Cet e-mail a déjà un compte." };
  }
  const restaurants = source.role === "owner" || source.role === "admin" ? null : lieuxChoisis(source.restaurants);
  if (restaurants === null && source.role !== "owner" && source.role !== "admin") {
    return { ok: false as const, message: "Choisis au moins un restaurant." };
  }
  const actif = source.actif !== false;
  const apres = actuel
    ? liste.map((compte) => (compte.id === actuel.id ? { ...compte, role: source.role as RoleAdmin, actif } : compte))
    : liste;
  if (proprietairesActifs(apres) < 1 && !(source.role === "owner" && actif)) {
    return { ok: false as const, message: "Le dernier propriétaire reste actif." };
  }
  if (action === "creer") {
    if (motDePasse.length < 8 || motDePasse.length > 200) return { ok: false as const, message: "Le mot de passe doit faire au moins 8 caractères." };
    const compte = await creerCompte({ email, nom, motDePasse, role: source.role, restaurants });
    return { ok: true as const, liste: [...liste, { ...compte, actif }] };
  }
  if (motDePasse.length > 0 && motDePasse.length < 8) return { ok: false as const, message: "Le mot de passe doit faire au moins 8 caractères." };
  let sel = actuel?.sel ?? "";
  let empreinte = actuel?.empreinte ?? "";
  if (motDePasse.length >= 8) {
    const nouveauSel = crypto.getRandomValues(new Uint8Array(16));
    sel = versBase64Url(nouveauSel);
    empreinte = versBase64Url(await hasherMot(motDePasse, nouveauSel));
  }
  const compte: UtilisateurAdmin = {
    id: actuel?.id ?? "",
    email,
    nom,
    role: source.role,
    restaurants,
    actif,
    sel,
    empreinte,
  };
  return { ok: true as const, liste: liste.map((item) => (item.id === compte.id ? compte : item)) };
}

export async function creerCompte(saisie: { email: string; nom: string; motDePasse: string; role: RoleAdmin; restaurants: string[] | null }) {
  const email = emailValide(saisie.email);
  const motDePasse = saisie.motDePasse.trim();
  if (!email || motDePasse.length < 8) throw new Error("Compte inutilisable.");
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const empreinte = await hasherMot(motDePasse, sel);
  return {
    id: crypto.randomUUID(),
    email,
    nom: saisie.nom.trim() || "GAMAUS",
    role: saisie.role,
    restaurants: saisie.restaurants,
    actif: true,
    sel: versBase64Url(sel),
    empreinte: versBase64Url(empreinte),
  } satisfies UtilisateurAdmin;
}

function profil(utilisateur: UtilisateurAdmin) {
  return {
    email: utilisateur.email,
    nom: utilisateur.nom,
    role: utilisateur.role,
    restaurants: utilisateur.role === "owner" || utilisateur.role === "admin" ? null : utilisateur.restaurants ?? [],
    chiffres: chiffresVisibles(utilisateur.role),
  };
}

function sansLienPaiement(commande: CommandeEnregistree) {
  const { stripeSessionUrl: _lien, ...reste } = commande;
  return { ...reste, historique: commande.historique ?? [] };
}

async function commandesVisibles(depot: DepotCommandes, utilisateur: UtilisateurAdmin) {
  return portee(utilisateur, (await depot.lister()).filter(estCommande));
}

function periodeDepuis(url: URL) {
  return periodeDe({ preset: url.searchParams.get("preset") ?? undefined, de: url.searchParams.get("de") ?? undefined, a: url.searchParams.get("a") ?? undefined });
}

export type ServiceAdmin = {
  lireReglages: () => Promise<unknown>;
  ecrireReglages: (reglages: ReglagesService) => Promise<void>;
  reservations: DepotReservations;
  uber: AccesUber;
  rembourser?: (commande: CommandeEnregistree) => Promise<{ ok: true; id: string } | { ok: false; message: string }>;
  lireCarte?: () => Promise<unknown>;
  ecrireCarte?: (corps: unknown) => Promise<void>;
  lireLieux?: () => Promise<unknown>;
  ecrireLieux?: (corps: unknown) => Promise<void>;
  lireAvis?: () => Promise<unknown>;
  ecrireAvis?: (corps: unknown) => Promise<void>;
  lireFidelite?: () => Promise<unknown>;
  ecrireFidelite?: (corps: unknown) => Promise<void>;
};

function depotFideliteAdmin(service?: ServiceAdmin): DepotFidelite | null {
  if (!service?.lireFidelite || !service.ecrireFidelite) return null;
  return { lire: service.lireFidelite, ecrire: service.ecrireFidelite };
}

export async function repondreAdmin(requete: Request, commandes: DepotCommandes, utilisateurs: DepotUtilisateurs, acces: AccesAdmin, service?: ServiceAdmin) {
  // Chaque réponse est limitée au rôle et aux restaurants autorisés pour la session.
  const url = new URL(requete.url);
  const morceaux = url.pathname.split("/").filter(Boolean);
  const indexAdmin = morceaux.lastIndexOf("admin");
  const reste = indexAdmin >= 0 ? morceaux.slice(indexAdmin + 1) : morceaux;
  const action = reste[0] ?? "";
  const suite = reste[1] ?? "";
  const ouvert = accesOuvert(acces);
  if (!ouvert) return fermee();

  if (requete.method === "POST" && action === "session") {
    let corps: { email?: unknown; motDePasse?: unknown };
    try {
      corps = (await requete.json()) as { email?: unknown; motDePasse?: unknown };
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    const email = typeof corps.email === "string" ? emailValide(corps.email) : null;
    const motDePasse = typeof corps.motDePasse === "string" ? corps.motDePasse : "";
    if (!email || motDePasse.length < 8 || motDePasse.length > 200) {
      return reponseJson({ message: "Ces identifiants n'ouvrent pas l'administration." }, 401);
    }
    const liste = await lireUtilisateurs(utilisateurs);
    let compte = liste.find((item) => item.email === email && item.actif);
    if (liste.length === 0) {
      const sel = crypto.getRandomValues(new Uint8Array(16));
      const [attendu, saisi] = await Promise.all([hasherMot(ouvert.motDePasse, sel), hasherMot(motDePasse, sel)]);
      if (email !== ouvert.email || !octetsEgaux(attendu, saisi)) return reponseJson({ message: "Ces identifiants n'ouvrent pas l'administration." }, 401);
      compte = {
        id: crypto.randomUUID(),
        email: ouvert.email,
        nom: "Propriétaire",
        role: "owner",
        restaurants: null,
        actif: true,
        sel: versBase64Url(sel),
        empreinte: versBase64Url(attendu),
      };
      await utilisateurs.ecrire([compte]);
    } else if (!compte) {
      await hasherMot(motDePasse, crypto.getRandomValues(new Uint8Array(16)));
      return reponseJson({ message: "Ces identifiants n'ouvrent pas l'administration." }, 401);
    } else {
      const saisi = await hasherMot(motDePasse, depuisBase64Url(compte.sel));
      if (!octetsEgaux(saisi, depuisBase64Url(compte.empreinte))) {
        return reponseJson({ message: "Ces identifiants n'ouvrent pas l'administration." }, 401);
      }
    }
    return reponseJson(profil(compte), 200, await ouvrirSession(compte, ouvert.secret, https(requete)));
  }

  if (requete.method === "POST" && action === "sortie") {
    return reponseJson({ ok: true }, 200, cookieSession("", https(requete), 0));
  }

  const utilisateur = await sessionDe(lireCookie(requete.headers.get("cookie")), ouvert.secret, utilisateurs);
  if (!utilisateur) return refusee();

  if (requete.method === "GET" && action === "moi") return reponseJson(profil(utilisateur), 200);

  if (requete.method === "GET" && action === "vue") {
    const periode = periodeDepuis(url);
    const toutes = await commandesVisibles(commandes, utilisateur);
    const vue = calculerVue(toutes, toutes, periode.debut, periode.fin, chiffresVisibles(utilisateur.role));
    if (!vue.chiffres) vue.recentes = vue.recentes.map((commande) => ({ ...commande, total: 0 }));
    return reponseJson({ ...vue, periode: { de: periode.de, a: periode.a } }, 200);
  }

  if (requete.method === "GET" && action === "commandes" && !suite) {
    const periode = periodeDepuis(url);
    const pageDemandee = Number(url.searchParams.get("page") ?? "1");
    const page = Number.isInteger(pageDemandee) && pageDemandee > 0 ? pageDemandee : 1;
    const filtre = filtrerListe(await commandesVisibles(commandes, utilisateur), {
      q: url.searchParams.get("q") ?? "",
      statut: url.searchParams.get("statut") ?? "",
      restaurant: url.searchParams.get("restaurant") ?? "",
      mode: url.searchParams.get("mode") ?? "",
      paiement: url.searchParams.get("paiement") ?? "",
      debut: periode.debut,
      fin: periode.fin,
    });
    const pages = Math.max(1, Math.ceil(filtre.length / TAILLE_PAGE));
    const courante = Math.min(page, pages);
    return reponseJson({
      commandes: filtre.slice((courante - 1) * TAILLE_PAGE, courante * TAILLE_PAGE).map(resume),
      total: filtre.length,
      page: courante,
      pages,
      chiffres: chiffresVisibles(utilisateur.role),
    }, 200);
  }

  if (requete.method === "GET" && action === "commandes" && suite) {
    if (!/^[0-9a-f-]{36}$/i.test(suite)) return reponseJson({ message: "Cette commande est introuvable." }, 404);
    const commande = (await commandesVisibles(commandes, utilisateur)).find((item) => item.cle === suite);
    if (!commande) return reponseJson({ message: "Cette commande est introuvable." }, 404);
    return reponseJson(sansLienPaiement(commande), 200);
  }

  if (requete.method === "POST" && action === "statut") {
    let corps: { cle?: unknown; statut?: unknown };
    try {
      corps = (await requete.json()) as { cle?: unknown; statut?: unknown };
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    if (typeof corps.cle !== "string" || !/^[0-9a-f-]{36}$/i.test(corps.cle) || !estStatut(corps.statut)) {
      return reponseJson({ message: "Ce changement n'est pas possible." }, 400);
    }
    const actuelle = (await commandesVisibles(commandes, utilisateur)).find((item) => item.cle === corps.cle);
    if (!actuelle) return reponseJson({ message: "Cette commande est introuvable." }, 404);
    if (actuelle.statut === corps.statut) return reponseJson(sansLienPaiement(actuelle), 200);
    const resultat = statutCuisine(actuelle, corps.statut);
    if (!resultat.ok) return reponseJson({ message: resultat.message }, 400);
    let suivante: CommandeEnregistree = noterNotification({
      ...resultat.commande,
      historique: [...(actuelle.historique ?? []), { le: new Date().toISOString(), statut: corps.statut, par: utilisateur.email }],
    }, corps.statut);
    if (corps.statut === "annulee" && service) {
      await libererCreneau(service.reservations, suivante.cle);
      const depot = depotFideliteAdmin(service);
      if (depot) await synchroniserAnnulationFidelite(depot, suivante);
    }
    await commandes.ecrire(suivante.cle, suivante);
    return reponseJson(sansLienPaiement(suivante), 200);
  }

  if (requete.method === "GET" && action === "cuisine") {
    const rang = (statut: StatutCommande) => (statut === "remise" || statut === "annulee" ? 1 : 0);
    const commandesCuisine = (await commandesVisibles(commandes, utilisateur))
      .sort((a, b) => rang(a.statut) - rang(b.statut) || b.creeLe.localeCompare(a.creeLe))
      .slice(0, 200)
      .map(sansLienPaiement);
    return reponseJson({ commandes: commandesCuisine }, 200);
  }

  if (requete.method === "GET" && action === "lieux") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const lieux = publierLieux(service?.lireLieux ? await service.lireLieux() : null);
    const permis = utilisateur.restaurants;
    return reponseJson({ lieux: permis == null ? lieux : lieux.filter((lieu) => permis.includes(lieu.id)) }, 200);
  }

  if (requete.method === "POST" && action === "lieux") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    if (!service?.lireLieux || !service.ecrireLieux) return reponseJson({ message: "Les restaurants ne sont pas branchés." }, 503);
    let corps: unknown;
    try {
      corps = await requete.json();
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    const fiche = lireFiche(corps);
    if (!fiche) return reponseJson({ message: "L'adresse, le téléphone ou un horaire n'est pas valable." }, 400);
    if (utilisateur.restaurants != null && !utilisateur.restaurants.includes(fiche.id)) {
      return reponseJson({ message: "Ce restaurant n'est pas dans tes établissements." }, 403);
    }
    const actuel = await service.lireLieux();
    const fiches = lireFiches(actuel).filter((item) => item.id !== fiche.id);
    const enregistre = { fiches: [...fiches, fiche] };
    await service.ecrireLieux(enregistre);
    const lieu = publierLieux(enregistre).find((item) => item.id === fiche.id);
    return reponseJson({ lieu }, 200);
  }

  if (requete.method === "GET" && action === "avis") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    return reponseJson(classer(service?.lireAvis ? await service.lireAvis() : null), 200);
  }

  if (requete.method === "POST" && action === "avis") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    if (!service?.lireAvis || !service.ecrireAvis) return reponseJson({ message: "Les avis ne sont pas branchés." }, 503);
    let corps: unknown;
    try {
      corps = await requete.json();
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    const source = corps && typeof corps === "object" ? corps as { id?: unknown; decision?: unknown } : {};
    const suivant = decider(await service.lireAvis(), typeof source.id === "string" ? source.id : "", source.decision);
    if (!suivant) return reponseJson({ message: "Cet avis ne peut pas recevoir cette décision." }, 400);
    await service.ecrireAvis(suivant);
    return reponseJson(classer(suivant), 200);
  }

  if (requete.method === "GET" && action === "carte") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const brut = service?.lireCarte ? await service.lireCarte() : null;
    return reponseJson({ produits: publierCarte(brut), categories: publierCategories(brut) }, 200);
  }

  if (requete.method === "POST" && action === "carte") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    if (!service?.lireCarte || !service.ecrireCarte) return reponseJson({ message: "La carte n'est pas branchée." }, 503);
    let corps: unknown;
    try {
      corps = await requete.json();
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    const actuel = await service.lireCarte();
    const source = corps && typeof corps === "object" ? corps as { ordre?: unknown; id?: unknown } : null;
    if (source && Array.isArray(source.ordre) && source.id == null) {
      const enregistre = { produits: lireStock(actuel), ordre: lireOrdre({ ordre: source.ordre }) };
      await service.ecrireCarte(enregistre);
      return reponseJson({ categories: publierCategories(enregistre) }, 200);
    }
    const retouche = lireRetouche(corps);
    if (!retouche) return reponseJson({ message: "Ce plat ou ce prix n'est pas valable. Un prix va de 0,50 € à 80 €." }, 400);
    const stock = lireStock(actuel).filter((item) => item.id !== retouche.id);
    const enregistre = { produits: [...stock, retouche], ordre: lireOrdre(actuel) };
    await service.ecrireCarte(enregistre);
    const produit = publierCarte(enregistre).find((item) => item.id === retouche.id);
    return reponseJson({ produit }, 200);
  }

  if (requete.method === "GET" && action === "reglages") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const reglages = service ? lireReglages(await service.lireReglages()) : reglagesParDefaut();
    const zones = utilisateur.role === "manager" ? reglages.livraison.zones.filter((zone) => (utilisateur.restaurants ?? []).includes(zone.restaurantId)) : reglages.livraison.zones;
    return reponseJson({ ...reglages, livraison: { ...reglages.livraison, zones }, uber: service ? uberOuvert(service.uber) : false }, 200);
  }

  if (requete.method === "POST" && action === "reglages") {
    if (!service) return reponseJson({ message: "Les réglages ne sont pas branchés." }, 503);
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    let corps: unknown;
    try {
      corps = await requete.json();
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    const reglages = lireReglages(corps);
    if (utilisateur.role === "manager") {
      const permis = new Set(utilisateur.restaurants ?? []);
      if (reglages.livraison.zones.some((zone) => !permis.has(zone.restaurantId))) {
        return reponseJson({ message: "Cette zone n'est pas dans tes établissements." }, 403);
      }
      const actuels = lireReglages(await service.lireReglages());
      reglages.livraison.zones = [...actuels.livraison.zones.filter((zone) => !permis.has(zone.restaurantId)), ...reglages.livraison.zones];
    }
    await service.ecrireReglages(reglages);
    return reponseJson(reglages, 200);
  }

  if (requete.method === "POST" && action === "especes") {
    let corps: { cle?: unknown };
    try {
      corps = (await requete.json()) as { cle?: unknown };
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    if (typeof corps.cle !== "string") return reponseJson({ message: "Cette commande est introuvable." }, 404);
    const actuelle = (await commandesVisibles(commandes, utilisateur)).find((item) => item.cle === corps.cle);
    if (!actuelle) return reponseJson({ message: "Cette commande est introuvable." }, 404);
    const encaisse = encaisserEspeces(actuelle);
    if (!encaisse.ok) return reponseJson({ message: encaisse.message }, 400);
    let suivante = encaisse.commande;
    const depot = depotFideliteAdmin(service);
    if (depot && service) {
      const programme = lireReglages(await service.lireReglages()).fidelite;
      suivante = await synchroniserCommandePayee(depot, programme, suivante);
    }
    await commandes.ecrire(suivante.cle, suivante);
    return reponseJson(sansLienPaiement(suivante), 200);
  }

  if (requete.method === "POST" && action === "uber") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    if (!service || !uberOuvert(service.uber)) {
      return reponseJson({ message: "Uber Direct n'est pas configuré. La livraison se fait avec les livreurs du restaurant." }, 503);
    }
    let corps: { cle?: unknown };
    try {
      corps = (await requete.json()) as { cle?: unknown };
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    if (typeof corps.cle !== "string") return reponseJson({ message: "Cette commande est introuvable." }, 404);
    const actuelle = (await commandesVisibles(commandes, utilisateur)).find((item) => item.cle === corps.cle);
    if (!actuelle || actuelle.fulfillment !== "livraison" || !actuelle.adresse) return reponseJson({ message: "Cette commande n'est pas une livraison." }, 400);
    if (actuelle.uberLivraisonId) return reponseJson(sansLienPaiement(actuelle), 200);
    const lieu = getSpot(actuelle.restaurantId);
    if (!lieu?.phoneTel) return reponseJson({ message: "Le téléphone du restaurant manque pour Uber Direct." }, 400);
    const coursier = await creerLivraisonUber(service.uber, {
      pickup: JSON.stringify({ street_address: [lieu.street], city: lieu.city, zip_code: lieu.postalCode, country: "FR", state: lieu.postalCode.slice(0, 2) }),
      dropoff: JSON.stringify({ street_address: [actuelle.adresse], city: "", zip_code: (actuelle.adresse.match(/\b\d{5}\b/) ?? [""])[0], country: "FR", state: "" }),
      pickupNom: "GAMAUS",
      dropoffNom: actuelle.nom,
      pickupTel: lieu.phoneTel,
      dropoffTel: actuelle.telephone,
      plats: actuelle.lines.map((ligne) => ({ name: ligne.nom, quantity: ligne.quantity })),
    });
    if (!coursier.ok) return reponseJson({ message: coursier.message }, 502);
    const suivante = { ...actuelle, uberLivraisonId: coursier.id, uberStatut: coursier.statut };
    await commandes.ecrire(suivante.cle, suivante);
    return reponseJson(sansLienPaiement(suivante), 200);
  }

  if (requete.method === "GET" && action === "utilisateurs") {
    if (utilisateur.role !== "owner" && utilisateur.role !== "admin") {
      return reponseJson({ message: "Cette rubrique est réservée au propriétaire." }, 403);
    }
    const liste = await lireUtilisateurs(utilisateurs);
    return reponseJson({ utilisateurs: liste.map(comptePublic) }, 200);
  }

  if (requete.method === "POST" && action === "utilisateurs") {
    if (utilisateur.role !== "owner" && utilisateur.role !== "admin") {
      return reponseJson({ message: "Cette rubrique est réservée au propriétaire." }, 403);
    }
    let corps: unknown;
    try {
      corps = await requete.json();
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    const liste = await lireUtilisateurs(utilisateurs);
    const resultat = await modifierEquipe(liste, utilisateur, corps);
    if (!resultat.ok) return reponseJson({ message: resultat.message }, 400);
    await utilisateurs.ecrire(resultat.liste);
    return reponseJson({ utilisateurs: resultat.liste.map(comptePublic) }, 200);
  }

  if (requete.method === "GET" && action === "journal") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const entrees = (await commandesVisibles(commandes, utilisateur)).flatMap((commande) =>
      (commande.historique ?? []).map((ligne) => ({
        le: ligne.le,
        numero: commande.numero,
        cle: commande.cle,
        statut: ligne.statut,
        par: ligne.par,
      })),
    );
    entrees.sort((a, b) => b.le.localeCompare(a.le));
    return reponseJson({ entrees: entrees.slice(0, 200) }, 200);
  }

  if (requete.method === "GET" && action === "notifications") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const notifications = (await commandesVisibles(commandes, utilisateur)).flatMap((commande) =>
      (commande.notifications ?? []).map((ligne) => ({
        le: ligne.le,
        numero: commande.numero,
        cle: commande.cle,
        evenement: ligne.evenement,
        etat: ligne.etat,
        detail: ligne.detail,
      })),
    );
    notifications.sort((a, b) => b.le.localeCompare(a.le));
    return reponseJson({ notifications: notifications.slice(0, 200) }, 200);
  }

  if (requete.method === "GET" && action === "paiements") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const chiffres = chiffresVisibles(utilisateur.role);
    const paiements = (await commandesVisibles(commandes, utilisateur))
      .map((commande) => ({
        cle: commande.cle,
        numero: commande.numero,
        nom: commande.nom,
        restaurant: commande.restaurant,
        creeLe: commande.creeLe,
        total: chiffres ? commande.total : 0,
        paiement: commande.paiement ?? "aucun",
        payee: commande.payee === true,
        reglement: commande.reglement,
        rembourse: commande.rembourse === true,
      }))
      .sort((a, b) => b.creeLe.localeCompare(a.creeLe));
    return reponseJson({ paiements, chiffres }, 200);
  }

  if (requete.method === "GET" && action === "clients") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const chiffres = chiffresVisibles(utilisateur.role);
    const groupes = new Map<string, { nom: string; telephone: string; commandes: number; derniere: string; total: number }>();
    for (const commande of await commandesVisibles(commandes, utilisateur)) {
      const telephone = commande.telephone.replace(/\D/g, "");
      const cle = telephone || commande.nom.trim().toLowerCase();
      const deja = groupes.get(cle);
      if (!deja) {
        groupes.set(cle, { nom: commande.nom, telephone: commande.telephone, commandes: 1, derniere: commande.creeLe, total: commande.total });
      } else {
        deja.commandes += 1;
        deja.total = Math.round((deja.total + commande.total) * 100) / 100;
        if (commande.creeLe > deja.derniere) {
          deja.derniere = commande.creeLe;
          deja.nom = commande.nom;
        }
      }
    }
    const clients = [...groupes.values()]
      .map((client) => ({ ...client, total: chiffres ? client.total : 0 }))
      .sort((a, b) => b.derniere.localeCompare(a.derniere));
    return reponseJson({ clients, chiffres }, 200);
  }

  if (requete.method === "POST" && action === "remboursement") {
    if (utilisateur.role !== "owner" && utilisateur.role !== "admin") return reponseJson({ message: "Seul le propriétaire peut rembourser." }, 403);
    if (!service?.rembourser) return reponseJson({ message: "Le remboursement Stripe n'est pas ouvert." }, 503);
    let corps: { cle?: unknown };
    try {
      corps = (await requete.json()) as { cle?: unknown };
    } catch {
      return reponseJson({ message: "La demande est illisible." }, 400);
    }
    if (typeof corps.cle !== "string") return reponseJson({ message: "Cette commande est introuvable." }, 404);
    const actuelle = (await commandesVisibles(commandes, utilisateur)).find((item) => item.cle === corps.cle);
    if (!actuelle) return reponseJson({ message: "Cette commande est introuvable." }, 404);
    const resultat = await service.rembourser(actuelle);
    if (!resultat.ok) return reponseJson({ message: resultat.message }, 400);
    const note = noterRemboursement(actuelle, resultat.id);
    if (!note.ok) return reponseJson({ message: note.message }, 400);
    const depot = depotFideliteAdmin(service);
    if (depot) await synchroniserAnnulationFidelite(depot, note.commande);
    await commandes.ecrire(note.commande.cle, note.commande);
    return reponseJson(sansLienPaiement(note.commande), 200);
  }

  if (action === "fidelite") {
    if (utilisateur.role === "staff") return reponseJson({ message: "Cette rubrique n'est pas ouverte pour l'équipe." }, 403);
    const depot = depotFideliteAdmin(service);
    if (!depot) return reponseJson({ message: "La fidélité n'est pas branchée." }, 503);
    if (requete.method === "GET") {
      const programme = lireReglages(await service!.lireReglages()).fidelite;
      const stock = await appliquerExpirationDepot(depot, programme);
      const q = url.searchParams.get("q") ?? "";
      const telephone = telephoneFidelite(url.searchParams.get("telephone") ?? "");
      if (telephone) {
        const compte = stock.comptes.find((item) => item.telephone === telephone);
        return reponseJson({ compte: compte ? publierCompte(compte) : null, stats: statsFidelite(stock) }, 200);
      }
      return reponseJson({ comptes: chercherComptes(stock, q), stats: statsFidelite(stock) }, 200);
    }
    if (requete.method === "POST") {
      let corps: { telephone?: unknown; delta?: unknown; detail?: unknown };
      try {
        corps = (await requete.json()) as typeof corps;
      } catch {
        return reponseJson({ message: "La demande est illisible." }, 400);
      }
      const programme = lireReglages(await service!.lireReglages()).fidelite;
      const stock = await appliquerExpirationDepot(depot, programme);
      const resultat = ajusterAdmin(
        stock,
        typeof corps.telephone === "string" ? corps.telephone : "",
        Number(corps.delta),
        typeof corps.detail === "string" ? corps.detail : "",
        utilisateur.email,
      );
      if (!resultat.ok) return reponseJson({ message: resultat.message }, 400);
      await depot.ecrire(stock);
      return reponseJson({ compte: publierCompte(resultat.compte), stats: statsFidelite(stock) }, 200);
    }
    return reponseJson({ message: "Méthode refusée." }, 405);
  }

  return reponseJson({ message: "Cette demande n'existe pas." }, 404);
}
