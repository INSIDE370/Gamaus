// Vues administratives en lecture : paiements, clients, notifications, paramètres et journal.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../../outils/prix";
import { rolesAdmin, useSessionAdmin } from "./session";

function heure(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function useJson<T>(url: string) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(true);
  useEffect(() => {
    // Chaque rubrique partage le même cycle de chargement et annule la requête en quittant la page.
    const controleur = new AbortController();
    fetch(url, { signal: controleur.signal })
      .then(async (reponse) => {
        const corps = (await reponse.json()) as T & { message?: string };
        if (!reponse.ok) {
          setMessage(corps.message ?? "Cette rubrique n'a pas répondu.");
          return;
        }
        setDonnees(corps);
      })
      .catch((erreur: unknown) => {
        if (erreur instanceof DOMException && erreur.name === "AbortError") return;
        setMessage("Cette rubrique n'a pas répondu.");
      })
      .finally(() => setChargement(false));
    return () => controleur.abort();
  }, [url]);
  return { donnees, message, chargement };
}

const libellesStatut: Record<string, string> = {
  en_attente_paiement: "Attente de paiement",
  recue: "Reçue",
  en_preparation: "En préparation",
  prete: "Prête",
  en_livraison: "En livraison",
  remise: "Remise",
  annulee: "Annulée",
};

function paiementTexte(ligne: { payee: boolean; paiement: string; reglement: string; rembourse: boolean }) {
  if (ligne.rembourse) return "Remboursée";
  if (ligne.payee && ligne.reglement === "especes") return "Espèces encaissées";
  if (ligne.payee) return "Payée en ligne";
  if (ligne.paiement === "en_attente") return "Paiement en attente";
  if (ligne.paiement === "echoue") return "Paiement échoué";
  if (ligne.paiement === "annule") return "Paiement annulé";
  return "Espèces à encaisser";
}

export function PaiementsAdmin() {
  const { donnees, message, chargement } = useJson<{
    chiffres: boolean;
    paiements: { cle: string; numero: string; nom: string; restaurant: string; creeLe: string; total: number; paiement: string; payee: boolean; reglement: string; rembourse: boolean }[];
  }>("/api/admin/paiements");
  const lignes = donnees?.paiements ?? [];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Paiements</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Une commande en ligne n'est payée qu'après confirmation Stripe. Les remboursements faits hors de cet écran ne sont pas repris.</p>
      </div>
      {message ? <p className="text-sm font-semibold text-terracotta">{message}</p> : null}
      {chargement ? <p className="text-sm text-charbon/70">Chargement des paiements…</p> : null}
      {!chargement && !message && lignes.length === 0 ? <p className="rounded-3xl border border-charbon/10 bg-white px-5 py-8">Aucun paiement enregistré.</p> : null}
      {lignes.length > 0 ? (
        <div className="overflow-x-auto rounded-3xl border border-charbon/10 bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-charbon/10 text-charbon/60">
              <tr>
                <th className="px-4 py-3 font-semibold">Commande</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">État</th>
                <th className="px-4 py-3 font-semibold">Montant</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((ligne) => (
                <tr key={ligne.cle} className="border-b border-charbon/5 last:border-0">
                  <td className="px-4 py-3">
                    <Link to={`/admin/commandes/${ligne.cle}`} className="font-semibold underline">{ligne.numero}</Link>
                    <span className="mt-1 block text-charbon/60">{heure(ligne.creeLe)} · {ligne.restaurant}</span>
                  </td>
                  <td className="px-4 py-3">{ligne.nom}</td>
                  <td className="px-4 py-3">{paiementTexte(ligne)}</td>
                  <td className="px-4 py-3">{donnees?.chiffres ? formatPrice(ligne.total) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function ClientsAdmin() {
  const { donnees, message, chargement } = useJson<{
    chiffres: boolean;
    clients: { nom: string; telephone: string; commandes: number; derniere: string; total: number }[];
  }>("/api/admin/clients");
  const lignes = donnees?.clients ?? [];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Clients</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Personnes vues sur les commandes. Ce ne sont pas des comptes inscrits.</p>
      </div>
      {message ? <p className="text-sm font-semibold text-terracotta">{message}</p> : null}
      {chargement ? <p className="text-sm text-charbon/70">Chargement des clients…</p> : null}
      {!chargement && !message && lignes.length === 0 ? <p className="rounded-3xl border border-charbon/10 bg-white px-5 py-8">Aucun client sur les commandes.</p> : null}
      {lignes.length > 0 ? (
        <div className="overflow-x-auto rounded-3xl border border-charbon/10 bg-white">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-charbon/10 text-charbon/60">
              <tr>
                <th className="px-4 py-3 font-semibold">Nom</th>
                <th className="px-4 py-3 font-semibold">Téléphone</th>
                <th className="px-4 py-3 font-semibold">Commandes</th>
                <th className="px-4 py-3 font-semibold">Dernière</th>
                <th className="px-4 py-3 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((ligne) => (
                <tr key={`${ligne.telephone}-${ligne.nom}`} className="border-b border-charbon/5 last:border-0">
                  <td className="px-4 py-3 font-semibold">{ligne.nom}</td>
                  <td className="px-4 py-3">{ligne.telephone}</td>
                  <td className="px-4 py-3">{ligne.commandes}</td>
                  <td className="px-4 py-3">{heure(ligne.derniere)}</td>
                  <td className="px-4 py-3">{donnees?.chiffres ? formatPrice(ligne.total) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function JournalAdmin() {
  const { donnees, message, chargement } = useJson<{
    entrees: { le: string; numero: string; cle: string; statut: string; par: string }[];
  }>("/api/admin/journal");
  const lignes = donnees?.entrees ?? [];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Journal d'activité</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Changements de statut enregistrés sur les commandes.</p>
      </div>
      {message ? <p className="text-sm font-semibold text-terracotta">{message}</p> : null}
      {chargement ? <p className="text-sm text-charbon/70">Chargement du journal…</p> : null}
      {!chargement && !message && lignes.length === 0 ? <p className="rounded-3xl border border-charbon/10 bg-white px-5 py-8">Aucun changement de statut enregistré.</p> : null}
      {lignes.length > 0 ? (
        <ul className="space-y-3">
          {lignes.map((ligne) => (
            <li key={`${ligne.cle}-${ligne.le}-${ligne.statut}`} className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
              <Link to={`/admin/commandes/${ligne.cle}`} className="font-semibold underline">{ligne.numero}</Link>
              <span> · {libellesStatut[ligne.statut] ?? ligne.statut}</span>
              <span className="mt-1 block text-charbon/60">{heure(ligne.le)} · {ligne.par}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function NotificationsAdmin() {
  const { donnees, message, chargement } = useJson<{
    notifications: { le: string; numero: string; cle: string; evenement: string; etat: string; detail: string }[];
  }>("/api/admin/notifications");
  const lignes = donnees?.notifications ?? [];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Notifications</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Chaque commande est annoncée dans l'administration et à l'écran cuisine.</p>
      </div>
      {message ? <p className="text-sm font-semibold text-terracotta">{message}</p> : null}
      {chargement ? <p className="text-sm text-charbon/70">Chargement des notifications…</p> : null}
      {!chargement && !message && lignes.length === 0 ? <p className="rounded-3xl border border-charbon/10 bg-white px-5 py-8">Aucune notification notée.</p> : null}
      {lignes.length > 0 ? (
        <ul className="space-y-3">
          {lignes.map((ligne) => (
            <li key={`${ligne.cle}-${ligne.le}-${ligne.evenement}`} className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
              <Link to={`/admin/commandes/${ligne.cle}`} className="font-semibold underline">{ligne.numero}</Link>
              <span> · {libellesStatut[ligne.evenement] ?? ligne.evenement}</span>
              <span className="mt-1 block text-charbon/60">{heure(ligne.le)} · Annoncée ici · {ligne.detail}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const modesLivraison: Record<string, string> = {
  aucun: "Aucun frais de course",
  zones: "Frais par zone",
  distance: "Frais selon la distance",
};

type ReglagesVisibles = {
  livraison: { mode: string; zones?: unknown[] };
  distance?: { paliers?: unknown[] };
  creneaux: { actif: boolean; capacite: number; pasMinutes: number; fermes: string[]; ajoutes?: string[] };
  promotion?: { actif: boolean; pourcent: number };
  paiementEnLigne?: { actif: boolean; pourcent: number; fixe: number };
  fidelite?: unknown;
  uber?: boolean;
};

export function ParametresAdmin() {
  const profil = useSessionAdmin();
  const { donnees, message, chargement } = useJson<ReglagesVisibles>("/api/admin/reglages");
  const [reglages, setReglages] = useState<ReglagesVisibles | null>(null);
  const [note, setNote] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [alertes, setAlertes] = useState(() => typeof Notification !== "undefined" && Notification.permission === "granted");

  useEffect(() => {
    if (donnees) setReglages(donnees);
  }, [donnees]);

  async function enregistrer(suivant: ReglagesVisibles) {
    setEnvoi(true);
    setNote("");
    const { uber: _uber, ...corps } = suivant;
    try {
      const reponse = await fetch("/api/admin/reglages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corps),
      });
      const lu = (await reponse.json()) as ReglagesVisibles & { message?: string };
      if (!reponse.ok) {
        setNote(lu.message ?? "Le réglage n'a pas été enregistré.");
        return;
      }
      setReglages({ ...suivant, ...lu, uber: suivant.uber });
      setNote("Enregistré. Le site public suit ce réglage.");
    } catch {
      setNote("Le réglage n'a pas été enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  async function activerAlertes() {
    if (typeof Notification === "undefined") {
      setNote("Ce navigateur n'affiche pas les alertes.");
      return;
    }
    const permission = await Notification.requestPermission();
    setAlertes(permission === "granted");
    setNote(permission === "granted" ? "Les alertes de cet appareil sont ouvertes." : "Les alertes de cet appareil restent fermées.");
  }

  const courant = reglages;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Paramètres</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Ouvre la réservation et les alertes. Les secrets du serveur ne s'affichent pas ici.</p>
      </div>
      {message || note ? <p className="text-sm font-semibold">{note || message}</p> : null}
      <ul className="space-y-3">
        <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
          <p className="font-semibold">Session</p>
          <p className="text-charbon/70">{profil.nom} · {rolesAdmin[profil.role]} · {profil.email}</p>
        </li>
        <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
          <p className="font-semibold">Livraison</p>
          <p className="text-charbon/70">{chargement ? "Chargement…" : courant ? `Ouverte · ${modesLivraison[courant.livraison.mode] ?? courant.livraison.mode}` : "Réglage indisponible"}</p>
          <p className="mt-1 text-charbon/60">Les zones et les frais se règlent dans Livraison. Sans zone, la course n'ajoute rien.</p>
        </li>
        <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
          <p className="font-semibold">Frais de paiement en ligne</p>
          <p className="text-charbon/70">
            {courant?.paiementEnLigne?.actif === false
              ? "Désactivés : le client paie le même total qu'en espèces."
              : `Actifs · ${courant?.paiementEnLigne?.pourcent ?? 1.5} % + ${(courant?.paiementEnLigne?.fixe ?? 0.25).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} (tarif Stripe carte standard EEE).`}
          </p>
          {courant ? (
            <button
              type="button"
              disabled={envoi}
              onClick={() =>
                void enregistrer({
                  ...courant,
                  paiementEnLigne: {
                    actif: !(courant.paiementEnLigne?.actif !== false),
                    pourcent: courant.paiementEnLigne?.pourcent ?? 1.5,
                    fixe: courant.paiementEnLigne?.fixe ?? 0.25,
                  },
                })
              }
              className="mt-3 min-h-10 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire disabled:opacity-60"
            >
              {courant.paiementEnLigne?.actif === false ? "Activer les frais carte" : "Désactiver les frais carte"}
            </button>
          ) : null}
        </li>
        <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
          <p className="font-semibold">Créneaux</p>
          <p className="text-charbon/70">{courant?.creneaux.actif !== false ? "La réservation de créneau est ouverte. Le créneau est tenu à la commande." : "La réservation de créneau est fermée."}</p>
          {courant ? (
            <button type="button" disabled={envoi} onClick={() => void enregistrer({ ...courant, creneaux: { ...courant.creneaux, actif: !courant.creneaux.actif } })} className="mt-3 min-h-10 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire disabled:opacity-60">
              {courant.creneaux.actif ? "Fermer la réservation" : "Ouvrir la réservation"}
            </button>
          ) : null}
        </li>
        <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
          <p className="font-semibold">Uber Direct</p>
          <p className="text-charbon/70">{courant?.uber ? "Ouvert. Une livraison peut partir avec un coursier Uber." : "La livraison est ouverte avec les livreurs du restaurant. Uber Direct attend ses identifiants sur le serveur."}</p>
        </li>
        <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4 text-sm">
          <p className="font-semibold">Messages</p>
          <p className="text-charbon/70">{alertes ? "Les alertes de cet appareil sont ouvertes. Une commande nouvelle s'annonce ici et à l'écran cuisine." : "Les commandes s'annoncent dans l'administration. Les alertes de cet appareil sont fermées."}</p>
          {alertes ? null : (
            <button type="button" onClick={() => void activerAlertes()} className="mt-3 min-h-10 rounded-full bg-vert px-4 text-sm font-semibold text-white">
              Ouvrir les alertes
            </button>
          )}
        </li>
      </ul>
    </div>
  );
}
