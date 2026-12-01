// Écran cuisine : répartit les commandes par étape, poste et niveau d’urgence.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "../composants/Bouton";
import { spots } from "../donnees/lieux";
import { statutsCommande, type CommandeEnregistree, type ModeReception, type StatutCommande } from "../outils/calculCommande";
import {
  actionPrincipale,
  allergenesLigne,
  chronometre,
  colonneDe,
  colonnesActives,
  commandeTouchePoste,
  correspondMode,
  correspondRecherche,
  ecrireSeuilsKds,
  heureCourte,
  libellePriorite,
  libellesColonnes,
  libellesPostes,
  lireSeuilsKds,
  lignesPourPoste,
  minutesEcoulees,
  postesDeCommande,
  postesKds,
  prioriteCommande,
  tempsMoyenPreparation,
  triKds,
  type ColonneKds,
  type PosteKds,
  type PrioriteKds,
  type SeuilsKds,
} from "../outils/cuisineKds";
import { formatPrice } from "../outils/prix";
import { usePageMeta } from "../outils/referencement";

const libelles: Record<StatutCommande, string> = {
  en_attente_paiement: "Paiement en attente",
  recue: "Reçue",
  en_preparation: "En préparation",
  prete: "Prête",
  en_livraison: "En livraison",
  remise: "Remise",
  annulee: "Annulée",
};

const modes: Record<ModeReception, string> = {
  livraison: "Livraison",
  emporter: "Click & collect",
  surplace: "Sur place",
};

type Etape = "chargement" | "ferme" | "code" | "commandes" | "hors-ligne";
type Lecture = Partial<CommandeEnregistree> & { message?: string; commandes?: CommandeEnregistree[] };

function estCommandeLue(valeur: Lecture): valeur is CommandeEnregistree {
  return typeof valeur.numero === "string" && typeof valeur.cle === "string" && typeof valeur.total === "number" && Array.isArray(valeur.lines);
}

async function lireJson(reponse: Response): Promise<Lecture> {
  try {
    return (await reponse.json()) as Lecture;
  } catch {
    return {};
  }
}

function stylePriorite(priorite: PrioriteKds) {
  if (priorite === "urgent") return "border-terracotta bg-terracotta/15 text-terracotta";
  if (priorite === "attention") return "border-safran bg-safran/20 text-safran";
  return "border-white/20 bg-white/10 text-ivoire/80";
}

function CarteCommande({
  commande,
  nouvelle,
  enCours,
  annulation,
  probleme,
  poste,
  maintenant,
  seuils,
  onStatut,
  onProbleme,
}: {
  commande: CommandeEnregistree;
  nouvelle: boolean;
  enCours: boolean;
  annulation: boolean;
  probleme: boolean;
  poste: PosteKds | "tous";
  maintenant: number;
  seuils: SeuilsKds;
  onStatut: (cle: string, statut: StatutCommande) => void;
  onProbleme: (cle: string) => void;
}) {
  const [details, setDetails] = useState(false);
  const priorite = prioriteCommande(commande, seuils, maintenant);
  const principale = actionPrincipale(commande);
  const lignes = lignesPourPoste(commande, poste);
  const postes = postesDeCommande(commande);
  const tel = commande.telephone.replace(/[^\d+]/g, "");
  const minutes = minutesEcoulees(commande.creeLe, maintenant);

  return (
    <article
      className={`rounded-2xl border p-3 ${
        probleme
          ? "border-terracotta bg-terracotta/20"
          : nouvelle
            ? "border-safran bg-charbon-soft ring-2 ring-safran"
            : priorite === "urgent"
              ? "border-terracotta/70 bg-[#2a1614]"
              : priorite === "attention"
                ? "border-safran/50 bg-[#2a2414]"
                : "border-white/10 bg-white/5"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-2xl font-extrabold tracking-tight text-ivoire">{commande.numero}</p>
          <p className="mt-0.5 text-xs text-ivoire/65">
            {heureCourte(commande.creeLe)} · {modes[commande.fulfillment]}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className={`inline-flex min-h-7 items-center rounded-full border px-2 text-[11px] font-bold uppercase tracking-wide ${stylePriorite(priorite)}`}>
            {libellePriorite(priorite)}
          </span>
          <p className={`font-mono text-lg font-bold tabular-nums ${priorite === "urgent" ? "text-terracotta" : priorite === "attention" ? "text-safran" : "text-ivoire"}`}>
            {chronometre(commande.creeLe, maintenant)}
          </p>
          <p className="text-[11px] text-ivoire/50">{minutes} min</p>
        </div>
      </div>

      <p className="mt-2 truncate text-sm font-semibold text-ivoire">{commande.nom}</p>
      <p className="truncate text-xs text-ivoire/60">{commande.restaurant}</p>

      {commande.creneauSouhaite ? (
        <p className="mt-2 rounded-lg bg-white/5 px-2 py-1 text-xs text-safran">Créneau souhaité {commande.creneauSouhaite.replace(" ", " · ")}</p>
      ) : null}

      <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
        {lignes.map((ligne, index) => {
          const allergenes = allergenesLigne(ligne);
          return (
            <li key={`${ligne.productId}-${index}`} className="text-sm text-ivoire">
              <span className="font-bold tabular-nums text-safran">{ligne.quantity}×</span> {ligne.nom}
              {ligne.options.length > 0 ? <span className="block text-xs text-ivoire/55">{ligne.options.map((option) => option.nom).join(", ")}</span> : null}
              {allergenes.length > 0 ? <span className="block text-[11px] font-semibold text-terracotta">Allergènes : {allergenes.join(", ")}</span> : null}
            </li>
          );
        })}
      </ul>

      {poste !== "tous" && postes.length > 1 ? (
        <p className="mt-2 text-[11px] text-ivoire/45">Autres postes : {postes.filter((item) => item !== poste).map((item) => libellesPostes[item]).join(", ")}</p>
      ) : null}

      {details ? (
        <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-ivoire/70">
          <p>
            <a href={`tel:${tel}`} className="font-semibold text-ivoire underline">{commande.telephone}</a>
            {" · "}
            <a href={`sms:${tel}?&body=${encodeURIComponent(`GAMAUS : commande ${commande.numero}.`)}`} className="font-semibold text-ivoire underline">SMS</a>
          </p>
          {commande.adresse ? <p>{commande.adresse}</p> : null}
          <p>{formatPrice(commande.total)} · {commande.payee ? "Payée" : commande.reglement === "en_ligne" ? "Paiement en attente" : "Espèces"}</p>
          <Link to={`/facture/${commande.cle}`} className="inline-flex font-semibold text-ivoire underline">Facture</Link>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {statutsCommande
              .filter((statut) => statut !== commande.statut && statut !== "en_attente_paiement" && (commande.statut !== "en_attente_paiement" || statut === "annulee") && (statut !== "en_livraison" || commande.fulfillment === "livraison"))
              .map((statut) => {
                const armee = statut === "annulee" && annulation;
                const label = statut === "annulee" ? (armee ? "Confirmer" : "Annuler") : libelles[statut];
                return (
                  <button
                    key={statut}
                    type="button"
                    disabled={enCours}
                    onClick={() => onStatut(commande.cle, statut)}
                    className={`min-h-10 rounded-full px-3 text-xs font-semibold disabled:opacity-50 ${armee ? "bg-terracotta text-white" : "bg-white/10 text-ivoire"}`}
                  >
                    {label}
                  </button>
                );
              })}
          </div>
        </div>
      ) : null}

      <div className="mt-3 grid gap-2">
        {principale ? (
          <button
            type="button"
            disabled={enCours}
            onClick={() => onStatut(commande.cle, principale.statut)}
            className="min-h-12 rounded-xl bg-vert text-base font-bold text-white disabled:opacity-50"
          >
            {enCours ? "…" : principale.label}
          </button>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setDetails((valeur) => !valeur)} className="min-h-11 rounded-xl bg-white/10 text-sm font-semibold text-ivoire">
            {details ? "Moins" : "Détails"}
          </button>
          <button
            type="button"
            onClick={() => onProbleme(commande.cle)}
            className={`min-h-11 rounded-xl text-sm font-semibold ${probleme ? "bg-terracotta text-white" : "bg-white/10 text-ivoire"}`}
          >
            {probleme ? "OK" : "Problème"}
          </button>
        </div>
      </div>
    </article>
  );
}

function Colonne({
  id,
  commandes,
  nouvelles,
  enCours,
  annulation,
  problemes,
  poste,
  maintenant,
  seuils,
  onStatut,
  onProbleme,
}: {
  id: ColonneKds;
  commandes: CommandeEnregistree[];
  nouvelles: Set<string>;
  enCours: string | null;
  annulation: string | null;
  problemes: Set<string>;
  poste: PosteKds | "tous";
  maintenant: number;
  seuils: SeuilsKds;
  onStatut: (cle: string, statut: StatutCommande) => void;
  onProbleme: (cle: string) => void;
}) {
  const urgentes = commandes.filter((commande) => prioriteCommande(commande, seuils, maintenant) === "urgent").length;
  return (
    <section className="flex min-h-0 min-w-[16.5rem] flex-1 flex-col rounded-2xl bg-black/25">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-white/10 bg-[#1a1714]/95 px-3 py-3 backdrop-blur">
        <div>
          <h2 className="text-sm font-bold tracking-wide text-ivoire uppercase">{libellesColonnes[id]}</h2>
          <p className="text-xs text-ivoire/50">
            {commandes.length} commande{commandes.length > 1 ? "s" : ""}
            {urgentes > 0 ? ` · ${urgentes} urgente${urgentes > 1 ? "s" : ""}` : ""}
          </p>
        </div>
        <span className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-sm font-bold ${urgentes > 0 ? "bg-terracotta text-white" : "bg-white/10 text-ivoire"}`}>
          {commandes.length}
        </span>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-3 [scrollbar-color:#5a5248_transparent] [scrollbar-width:thin]">
        {commandes.length === 0 ? <p className="px-1 py-6 text-center text-sm text-ivoire/40">Aucune</p> : null}
        {commandes.map((commande) => (
          <CarteCommande
            key={commande.cle}
            commande={commande}
            nouvelle={nouvelles.has(commande.cle)}
            enCours={enCours === commande.cle}
            annulation={annulation === commande.cle}
            probleme={problemes.has(commande.cle)}
            poste={poste}
            maintenant={maintenant}
            seuils={seuils}
            onStatut={onStatut}
            onProbleme={onProbleme}
          />
        ))}
      </div>
    </section>
  );
}

export function KitchenPage({ dansAdmin = false }: { dansAdmin?: boolean }) {
  const champId = useId();
  const [etape, setEtape] = useState<Etape>("chargement");
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [commandes, setCommandes] = useState<CommandeEnregistree[]>([]);
  const [restaurant, setRestaurant] = useState("tous");
  const [historique, setHistorique] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [mode, setMode] = useState<ModeReception | "tous">("tous");
  const [poste, setPoste] = useState<PosteKds | "tous">("tous");
  const [seuils, setSeuils] = useState<SeuilsKds>(seuilsKdsParDefautSafe);
  const [reglageOuvert, setReglageOuvert] = useState(false);
  const [maj, setMaj] = useState("");
  const [enCours, setEnCours] = useState<string | null>(null);
  const [annulation, setAnnulation] = useState<string | null>(null);
  const [problemes, setProblemes] = useState<Set<string>>(new Set());
  const [nouvelles, setNouvelles] = useState<Set<string>>(new Set());
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [pleinEcran, setPleinEcran] = useState(false);
  const premier = useRef(true);
  const vues = useRef(new Set<string>());
  const enVol = useRef(false);
  const touche = useRef(false);
  const racine = useRef<HTMLDivElement>(null);

  usePageMeta("Cuisine | GAMAUS", "Écran des commandes click & collect et sur place.", "/cuisine");

  useEffect(() => {
    setSeuils(lireSeuilsKds());
  }, []);

  useEffect(() => {
    const existant = document.querySelector('meta[name="robots"]');
    const cree = !existant;
    const meta = existant ?? document.createElement("meta");
    if (!existant) {
      meta.setAttribute("name", "robots");
      document.head.append(meta);
    }
    const avant = meta.getAttribute("content");
    meta.setAttribute("content", "noindex, nofollow");
    return () => {
      if (cree) meta.remove();
      else if (avant) meta.setAttribute("content", avant);
      else meta.removeAttribute("content");
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const sync = () => setPleinEcran(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const noter = useCallback((liste: CommandeEnregistree[]) => {
    // Le premier chargement sert de référence ; seuls les arrivages suivants sont signalés.
    if (premier.current) {
      liste.forEach((commande) => vues.current.add(commande.cle));
      premier.current = false;
      setNouvelles(new Set());
      return;
    }
    const fraiches = new Set<string>();
    for (const commande of liste) {
      if (!vues.current.has(commande.cle)) fraiches.add(commande.cle);
      vues.current.add(commande.cle);
    }
    setNouvelles(fraiches);
    if (fraiches.size > 0 && typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification("GAMAUS cuisine", { body: fraiches.size === 1 ? "Nouvelle commande" : `${fraiches.size} nouvelles commandes` });
    }
  }, []);

  const charger = useCallback(async (silencieux = false) => {
    if (enVol.current || touche.current) return;
    // On évite de rafraîchir pendant une action cuisine pour ne pas écraser son résultat.
    enVol.current = true;
    try {
      const reponse = await fetch(dansAdmin ? "/api/admin/cuisine" : "/api/cuisine/commandes", { cache: "no-store" });
      const corps = await lireJson(reponse);
      if (reponse.status === 503) {
        setEtape("ferme");
        setMessage(corps.message ?? "L'écran cuisine n'est pas ouvert.");
        return;
      }
      if (reponse.status === 401) {
        if (dansAdmin) {
          setEtape("ferme");
          setMessage(corps.message ?? "La session n'est pas ouverte.");
          return;
        }
        setEtape("code");
        if (silencieux) setMessage("Le code est à ressaisir.");
        return;
      }
      if (!reponse.ok || !corps.commandes) {
        if (!silencieux) setEtape("hors-ligne");
        setMessage(corps.message ?? "Les commandes n'ont pas pu être lues.");
        return;
      }
      noter(corps.commandes);
      setCommandes(corps.commandes);
      setEtape("commandes");
      setMaj(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date()));
      if (!silencieux) setMessage("");
    } catch {
      if (!silencieux) setEtape("hors-ligne");
      setMessage("Les commandes n'ont pas pu être lues.");
    } finally {
      enVol.current = false;
    }
  }, [dansAdmin, noter]);

  useEffect(() => {
    void charger(false);
  }, [charger]);

  useEffect(() => {
    if (etape !== "commandes") return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void charger(true);
    }, 8000);
    return () => window.clearInterval(id);
  }, [etape, charger]);

  async function ouvrir(event: FormEvent) {
    event.preventDefault();
    if (envoi) return;
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/cuisine/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
        cache: "no-store",
      });
      const corps = await lireJson(reponse);
      if (reponse.status === 503) {
        setEtape("ferme");
        setMessage(corps.message ?? "L'écran cuisine n'est pas ouvert.");
        return;
      }
      if (!reponse.ok) {
        setMessage(corps.message ?? "Ce code n'ouvre pas l'écran.");
        return;
      }
      setCode("");
      await charger(false);
    } catch {
      setMessage("L'écran n'a pas pu s'ouvrir.");
    } finally {
      setEnvoi(false);
    }
  }

  async function fermer() {
    setMessage("");
    try {
      const reponse = await fetch("/api/cuisine/sortie", { method: "POST", cache: "no-store" });
      if (!reponse.ok) {
        setMessage("L'écran n'a pas pu se fermer.");
        return;
      }
      setCommandes([]);
      setEtape("code");
    } catch {
      setMessage("L'écran n'a pas pu se fermer.");
    }
  }

  async function demanderStatut(cle: string, statut: StatutCommande) {
    // Une annulation demande une seconde action, contrairement aux étapes normales de préparation.
    if (statut === "annulee" && annulation !== cle) {
      setAnnulation(cle);
      return;
    }
    setAnnulation(null);
    setEnCours(cle);
    touche.current = true;
    try {
      const reponse = await fetch(dansAdmin ? "/api/admin/statut" : "/api/cuisine/statut", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cle, statut }),
        cache: "no-store",
      });
      const corps = await lireJson(reponse);
      if (reponse.status === 401) {
        if (dansAdmin) {
          setEtape("ferme");
          setMessage(corps.message ?? "La session n'est pas ouverte.");
          return;
        }
        setEtape("code");
        setMessage("Le code est à ressaisir.");
        return;
      }
      if (!reponse.ok || !estCommandeLue(corps)) {
        setMessage(corps.message ?? "Le statut n'a pas changé.");
        return;
      }
      setCommandes((liste) => liste.map((item) => (item.cle === cle ? corps : item)));
      setProblemes((actuel) => {
        if (!actuel.has(cle)) return actuel;
        const suite = new Set(actuel);
        suite.delete(cle);
        return suite;
      });
      setMessage("");
    } catch {
      setMessage("Le statut n'a pas pu être envoyé.");
    } finally {
      touche.current = false;
      setEnCours(null);
    }
  }

  function basculerProbleme(cle: string) {
    setProblemes((actuel) => {
      const suite = new Set(actuel);
      if (suite.has(cle)) suite.delete(cle);
      else suite.add(cle);
      return suite;
    });
  }

  async function basculerPleinEcran() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await (racine.current ?? document.documentElement).requestFullscreen();
    } catch {
      setMessage("Le plein écran n'est pas disponible sur cet appareil.");
    }
  }

  function enregistrerSeuils(prochains: SeuilsKds) {
    const attentionMin = Math.min(60, Math.max(1, Math.round(prochains.attentionMin)));
    const urgentMin = Math.min(120, Math.max(attentionMin + 1, Math.round(prochains.urgentMin)));
    const valides = { attentionMin, urgentMin };
    setSeuils(valides);
    ecrireSeuilsKds(valides);
  }

  const filtrees = useMemo(() => {
    return commandes
      .filter((commande) => {
        if (restaurant !== "tous" && commande.restaurantId !== restaurant) return false;
        if (!historique && (commande.statut === "remise" || commande.statut === "annulee")) return false;
        if (commande.statut === "en_attente_paiement") return false;
        if (!correspondMode(commande, mode)) return false;
        if (!correspondRecherche(commande, recherche)) return false;
        if (!commandeTouchePoste(commande, poste)) return false;
        return true;
      })
      .sort((a, b) => triKds(a, b, seuils, maintenant));
  }, [commandes, restaurant, historique, mode, recherche, poste, seuils, maintenant]);

  const parColonne = useMemo(() => {
    // Chaque statut métier est projeté dans la colonne opérationnelle correspondante.
    const groupes: Record<ColonneKds, CommandeEnregistree[]> = {
      a_preparer: [],
      en_preparation: [],
      pretes: [],
      en_livraison: [],
      terminees: [],
    };
    for (const commande of filtrees) {
      const colonne = colonneDe(commande.statut);
      if (colonne) groupes[colonne].push(commande);
    }
    return groupes;
  }, [filtrees]);

  const indicateurs = useMemo(() => {
    const actives = commandes.filter((commande) => commande.statut !== "remise" && commande.statut !== "annulee" && commande.statut !== "en_attente_paiement");
    const enAttente = actives.filter((commande) => commande.statut === "recue").length;
    const enPrep = actives.filter((commande) => commande.statut === "en_preparation").length;
    const pretes = actives.filter((commande) => commande.statut === "prete" || commande.statut === "en_livraison").length;
    const urgentes = actives.filter((commande) => prioriteCommande(commande, seuils, maintenant) === "urgent").length;
    return {
      enAttente,
      enPrep,
      pretes,
      urgentes,
      moyenne: tempsMoyenPreparation(commandes),
    };
  }, [commandes, seuils, maintenant]);

  const colonnesVisibles: ColonneKds[] = historique ? [...colonnesActives, "terminees"] : colonnesActives;

  if (etape !== "commandes") {
    return (
      <div className={dansAdmin ? "mx-auto max-w-3xl" : "mx-auto max-w-3xl px-4 py-8 md:px-8"}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold tracking-[0.16em] text-terre uppercase">Cuisine</p>
          {dansAdmin ? null : <Link to="/admin" className="text-sm font-semibold underline">Administration</Link>}
        </div>
        <h1 className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">Les commandes</h1>
        <p className="mt-3 max-w-xl text-charbon/75">Écran cuisine GAMAUS. Livraison, click & collect et sur place.</p>
        {etape === "chargement" ? <p className="mt-8">Chargement des commandes…</p> : null}
        {etape === "ferme" ? <p className="mt-8 rounded-2xl bg-sable px-4 py-3 font-semibold">{message}</p> : null}
        {etape === "hors-ligne" ? (
          <div className="mt-8">
            <p className="rounded-2xl bg-sable px-4 py-3 font-semibold">{message}</p>
            <Button className="mt-4" onClick={() => void charger(false)}>Réessayer</Button>
          </div>
        ) : null}
        {etape === "code" && !dansAdmin ? (
          <form className="mt-8 max-w-md space-y-4" onSubmit={ouvrir}>
            <label className="block text-sm font-semibold" htmlFor={champId}>
              Code de la cuisine
              <input
                id={champId}
                required
                autoFocus
                type="password"
                name="code"
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="mt-2 w-full rounded-2xl border border-charbon/15 bg-white px-4 py-3"
              />
            </label>
            <Button type="submit" variant="vert" className="w-full sm:w-auto" disabled={envoi || code.trim().length < 8}>
              {envoi ? "Ouverture…" : "Ouvrir"}
            </Button>
            {message ? <p role="alert" className="rounded-2xl bg-sable px-4 py-3 text-sm font-semibold">{message}</p> : null}
          </form>
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={racine}
      className={`flex min-h-[70vh] flex-col bg-[#12100e] text-ivoire ${dansAdmin ? "-mx-4 md:-mx-8" : "min-h-screen"} ${pleinEcran ? "p-3" : dansAdmin ? "px-3 py-3 md:px-4" : "px-3 py-4 md:px-5"}`}
    >
      <header className="shrink-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-safran uppercase">KDS GAMAUS</p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">Cuisine</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void charger(true)} className="min-h-11 rounded-full bg-white/10 px-4 text-sm font-semibold">Actualiser</button>
            <button type="button" onClick={() => void basculerPleinEcran()} className="min-h-11 rounded-full bg-white/10 px-4 text-sm font-semibold">
              {pleinEcran ? "Quitter" : "Plein écran"}
            </button>
            <button type="button" onClick={() => setReglageOuvert((valeur) => !valeur)} className="min-h-11 rounded-full bg-white/10 px-4 text-sm font-semibold">Seuils</button>
            {dansAdmin ? null : <button type="button" onClick={() => void fermer()} className="min-h-11 rounded-full bg-white/10 px-4 text-sm font-semibold">Fermer</button>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <Indicateur label="À préparer" valeur={String(indicateurs.enAttente)} />
          <Indicateur label="En préparation" valeur={String(indicateurs.enPrep)} />
          <Indicateur label="Urgentes" valeur={String(indicateurs.urgentes)} alerte={indicateurs.urgentes > 0} />
          <Indicateur label="Prêtes" valeur={String(indicateurs.pretes)} />
          <Indicateur label="Temps moyen" valeur={indicateurs.moyenne == null ? "—" : `${indicateurs.moyenne} min`} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="N° commande, nom…"
            className="min-h-11 min-w-[12rem] flex-1 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-ivoire placeholder:text-ivoire/40"
          />
          <FiltreChips
            valeur={restaurant}
            options={[{ id: "tous", label: "Tous" }, ...spots.map((spot) => ({ id: spot.id, label: spot.city }))]}
            onChange={setRestaurant}
          />
          <FiltreChips
            valeur={mode}
            options={[
              { id: "tous", label: "Tous modes" },
              { id: "emporter", label: "C&C" },
              { id: "livraison", label: "Livraison" },
              { id: "surplace", label: "Sur place" },
            ]}
            onChange={(valeur) => setMode(valeur as ModeReception | "tous")}
          />
          <FiltreChips
            valeur={poste}
            options={[{ id: "tous", label: "Tous postes" }, ...postesKds.map((id) => ({ id, label: libellesPostes[id] }))]}
            onChange={(valeur) => setPoste(valeur as PosteKds | "tous")}
          />
          <button type="button" aria-pressed={historique} onClick={() => setHistorique((valeur) => !valeur)} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${historique ? "bg-safran text-charbon" : "bg-white/10"}`}>
            Terminées
          </button>
        </div>

        {reglageOuvert ? (
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
            <label className="text-sm font-semibold">
              Attention (min)
              <input
                type="number"
                min={1}
                max={60}
                value={seuils.attentionMin}
                onChange={(event) => enregistrerSeuils({ ...seuils, attentionMin: Number(event.target.value) || seuils.attentionMin })}
                className="mt-1 block w-24 rounded-lg border border-white/10 bg-black/30 px-2 py-2"
              />
            </label>
            <label className="text-sm font-semibold">
              Urgent (min)
              <input
                type="number"
                min={2}
                max={120}
                value={seuils.urgentMin}
                onChange={(event) => enregistrerSeuils({ ...seuils, urgentMin: Number(event.target.value) || seuils.urgentMin })}
                className="mt-1 block w-24 rounded-lg border border-white/10 bg-black/30 px-2 py-2"
              />
            </label>
            <p className="text-xs text-ivoire/55">Seuils enregistrés sur cet appareil. Priorité = âge depuis la réception.</p>
          </div>
        ) : null}

        <p className="text-xs text-ivoire/45">
          {filtrees.length} affichée{filtrees.length > 1 ? "s" : ""}
          {maj ? ` · sync ${maj}` : ""} · rafraîchi toutes les 8 s
        </p>
        {message ? <p role="alert" className="rounded-xl bg-terracotta/20 px-3 py-2 text-sm font-semibold text-terracotta">{message}</p> : null}
      </header>

      <div className="mt-3 flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
        {colonnesVisibles.map((id) => (
          <Colonne
            key={id}
            id={id}
            commandes={parColonne[id]}
            nouvelles={nouvelles}
            enCours={enCours}
            annulation={annulation}
            problemes={problemes}
            poste={poste}
            maintenant={maintenant}
            seuils={seuils}
            onStatut={(cle, statut) => void demanderStatut(cle, statut)}
            onProbleme={basculerProbleme}
          />
        ))}
      </div>
    </div>
  );
}

function seuilsKdsParDefautSafe(): SeuilsKds {
  return { attentionMin: 8, urgentMin: 15 };
}

function Indicateur({ label, valeur, alerte = false }: { label: string; valeur: string; alerte?: boolean }) {
  return (
    <div className={`rounded-2xl px-3 py-3 ${alerte ? "bg-terracotta/25" : "bg-white/5"}`}>
      <p className="text-[11px] font-semibold tracking-wide text-ivoire/55 uppercase">{label}</p>
      <p className={`mt-1 font-display text-2xl font-extrabold ${alerte ? "text-terracotta" : "text-ivoire"}`}>{valeur}</p>
    </div>
  );
}

function FiltreChips({
  valeur,
  options,
  onChange,
}: {
  valeur: string;
  options: { id: string; label: string }[];
  onChange: (valeur: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={valeur === option.id}
          onClick={() => onChange(option.id)}
          className={`min-h-11 rounded-full px-3 text-sm font-semibold ${valeur === option.id ? "bg-safran text-charbon" : "bg-white/10 text-ivoire"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
