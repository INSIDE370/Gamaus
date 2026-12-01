// API de l'écran cuisine : authentification et progression des commandes.
import { statutsCommande, type CommandeEnregistree, type StatutCommande } from "../outils/calculCommande";
import { synchroniserAnnulationFidelite, type DepotFidelite } from "./fideliteComptes";
import { statutCuisine } from "./reglesPaiement";
import { libererCreneau, noterNotification, type DepotReservations } from "./serviceRestaurant";

const NOM_COOKIE = "gamaus_cuisine";
const DUREE_MS = 12 * 60 * 60 * 1000;
const DUREE_S = DUREE_MS / 1000;

export type DepotCuisine = {
  lister: () => Promise<unknown[]>;
  lire: (cle: string) => Promise<CommandeEnregistree | null>;
  ecrire: (cle: string, commande: CommandeEnregistree) => Promise<void>;
};

function estCommande(valeur: unknown): valeur is CommandeEnregistree {
  if (!valeur || typeof valeur !== "object") return false;
  const commande = valeur as CommandeEnregistree;
  return typeof commande.cle === "string" && typeof commande.numero === "string" && typeof commande.creeLe === "string" && estStatut(commande.statut);
}

function normaliser(valeur: string) {
  return valeur.trim().toLowerCase().replace(/[\s-]/g, "");
}

function codeUtilisable(brut: string) {
  const code = normaliser(brut);
  if (code.length < 8 || code.length > 80) return null;
  return code;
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

async function empreinte(valeur: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(valeur)));
}

async function codesEgaux(saisi: string, attendu: string) {
  const [a, b] = await Promise.all([empreinte(normaliser(saisi)), empreinte(attendu)]);
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function signer(code: string, corps: string) {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return versBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(corps))));
}

async function creerSession(code: string) {
  const corps = versBase64Url(new TextEncoder().encode(JSON.stringify({ exp: Date.now() + DUREE_MS })));
  return `${corps}.${await signer(code, corps)}`;
}

async function sessionValide(jeton: string, code: string) {
  if (jeton.length > 500) return false;
  const point = jeton.lastIndexOf(".");
  if (point <= 0) return false;
  try {
    const corps = jeton.slice(0, point);
    const signature = depuisBase64Url(jeton.slice(point + 1));
    const attendue = depuisBase64Url(await signer(code, corps));
    if (signature.length !== attendue.length) return false;
    let diff = 0;
    for (let i = 0; i < signature.length; i += 1) diff |= signature[i] ^ attendue[i];
    if (diff !== 0) return false;
    const data = JSON.parse(new TextDecoder().decode(depuisBase64Url(corps))) as { exp?: unknown };
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

function lireCookie(entete: string | null, nom: string) {
  if (!entete) return "";
  for (const part of entete.split(";")) {
    const [cle, ...reste] = part.trim().split("=");
    if (cle === nom) return decodeURIComponent(reste.join("="));
  }
  return "";
}

function https(requete: Request) {
  return new URL(requete.url).protocol === "https:" || requete.headers.get("x-forwarded-proto") === "https";
}

function cookieSession(jeton: string, securise: boolean, maxAge: number) {
  const valeur = maxAge > 0 ? encodeURIComponent(jeton) : "";
  return `${NOM_COOKIE}=${valeur}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Strict${securise ? "; Secure" : ""}`;
}

function reponseJson(corps: unknown, statut: number, cookie?: string) {
  const headers = new Headers({ "cache-control": "no-store", "x-robots-tag": "noindex" });
  if (cookie) headers.append("set-cookie", cookie);
  return Response.json(corps, { status: statut, headers });
}

function actionDe(requete: Request) {
  const nom = new URL(requete.url).pathname.split("/").filter(Boolean).at(-1);
  if (nom === "session" || nom === "sortie" || nom === "commandes" || nom === "statut") return nom;
  return null;
}

function fermee() {
  return reponseJson({ message: "L'écran cuisine n'est pas ouvert." }, 503);
}

function refusee() {
  return reponseJson({ message: "Entre le code de la cuisine." }, 401);
}

async function lireJson(requete: Request) {
  const texte = await requete.text();
  if (texte.length > 8_000) return null;
  try {
    return JSON.parse(texte) as unknown;
  } catch {
    return null;
  }
}

function trier(commandes: CommandeEnregistree[]) {
  const rang = (statut: StatutCommande) => (statut === "remise" || statut === "annulee" ? 1 : 0);
  return [...commandes].sort((a, b) => rang(a.statut) - rang(b.statut) || b.creeLe.localeCompare(a.creeLe)).slice(0, 200);
}

export async function repondreCuisine(
  requete: Request,
  depot: DepotCuisine,
  codeBrut = "",
  reservations?: DepotReservations,
  fidelite?: DepotFidelite,
) {
  // Le code cuisine ouvre une session courte avant tout accès aux commandes.
  const code = codeUtilisable(codeBrut);
  if (!code) return fermee();
  const action = actionDe(requete);
  if (!action) return reponseJson({ message: "Cette adresse n'existe pas." }, 404);
  const securise = https(requete);

  if (action === "sortie") {
    if (requete.method !== "POST") return reponseJson({ message: "Méthode refusée." }, 405);
    return reponseJson({ ok: true }, 200, cookieSession("", securise, 0));
  }

  if (action === "session") {
    if (requete.method !== "POST") return reponseJson({ message: "Méthode refusée." }, 405);
    const corps = await lireJson(requete);
    const saisi = corps && typeof corps === "object" && "code" in corps ? (corps as { code?: unknown }).code : "";
    if (typeof saisi !== "string" || saisi.length > 80 || !(await codesEgaux(saisi, code))) {
      return reponseJson({ message: "Ce code n'ouvre pas l'écran." }, 401);
    }
    return reponseJson({ ok: true }, 200, cookieSession(await creerSession(code), securise, DUREE_S));
  }

  const jeton = lireCookie(requete.headers.get("cookie"), NOM_COOKIE);
  if (!(await sessionValide(jeton, code))) return refusee();

  if (action === "commandes") {
    if (requete.method !== "GET") return reponseJson({ message: "Méthode refusée." }, 405);
    const commandes = (await depot.lister()).filter(estCommande);
    return reponseJson({ commandes: trier(commandes) }, 200);
  }

  if (requete.method !== "POST") return reponseJson({ message: "Méthode refusée." }, 405);
  const corps = await lireJson(requete);
  const cle = corps && typeof corps === "object" && "cle" in corps ? (corps as { cle?: unknown }).cle : "";
  const statut = corps && typeof corps === "object" && "statut" in corps ? (corps as { statut?: unknown }).statut : "";
  if (typeof cle !== "string" || !/^[0-9a-f-]{36}$/i.test(cle)) {
    return reponseJson({ message: "Cette commande est introuvable." }, 400);
  }
  if (!estStatut(statut)) return reponseJson({ message: "Ce statut n'existe pas. Le paiement ne se change pas ici." }, 400);
  const actuelle = await depot.lire(cle);
  if (!actuelle || actuelle.cle !== cle) return reponseJson({ message: "Cette commande est introuvable." }, 404);
  const suivant = statutCuisine(actuelle, statut);
  if (!suivant.ok) return reponseJson({ message: suivant.message }, 400);
  const note = noterNotification(suivant.commande, statut);
  if (statut === "annulee") {
    if (reservations) await libererCreneau(reservations, cle);
    if (fidelite) await synchroniserAnnulationFidelite(fidelite, note);
  }
  await depot.ecrire(cle, note);
  return reponseJson(note, 200);
}
