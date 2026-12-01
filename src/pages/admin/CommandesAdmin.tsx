// Administration des commandes : recherche, détail, encaissement, remboursement et suivi des statuts.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { spots } from "../../donnees/lieux";
import { statutsCommande, type StatutCommande } from "../../outils/calculCommande";
import { formatPrice } from "../../outils/prix";
import { useSessionAdmin } from "./session";

type Resume = {
  cle: string;
  numero: string;
  nom: string;
  restaurantId: string;
  restaurant: string;
  creeLe: string;
  total: number;
  fulfillment: string;
  paiement: string;
  payee: boolean;
  statut: StatutCommande;
};

const libellesStatut: Record<string, string> = {
  en_attente_paiement: "Attente de paiement",
  recue: "Reçue",
  en_preparation: "En préparation",
  prete: "Prête",
  en_livraison: "En livraison",
  remise: "Remise",
  annulee: "Annulée",
};

const libellesMode: Record<string, string> = {
  livraison: "Livraison",
  emporter: "Click & collect",
  surplace: "Sur place",
};

function heureCommande(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function paiementTexte(commande: { payee: boolean; paiement: string }) {
  if (commande.payee) return "Payée";
  if (commande.paiement === "en_attente") return "Paiement en attente";
  if (commande.paiement === "echoue") return "Paiement échoué";
  if (commande.paiement === "annule") return "Paiement annulé";
  return "Espèces";
}

export function ListeCommandes() {
  const profil = useSessionAdmin();
  const [preset, setPreset] = useState("7");
  const [de, setDe] = useState("");
  const [a, setA] = useState("");
  const [q, setQ] = useState("");
  const [recherche, setRecherche] = useState("");
  const [statut, setStatut] = useState("");
  const [restaurant, setRestaurant] = useState("");
  const [mode, setMode] = useState("");
  const [paiement, setPaiement] = useState("");
  const [page, setPage] = useState(1);
  const [lignes, setLignes] = useState<Resume[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(true);
  const restaurants = spots.filter((spot) => profil.restaurants == null || profil.restaurants.includes(spot.id));

  useEffect(() => {
    const controleur = new AbortController();
    // Les filtres sont traduits en paramètres serveur pour conserver une pagination fiable.
    const params = new URLSearchParams({ preset, page: String(page) });
    if (preset === "perso" && de && a) {
      params.set("de", de);
      params.set("a", a);
    }
    if (recherche) params.set("q", recherche);
    if (statut) params.set("statut", statut);
    if (restaurant) params.set("restaurant", restaurant);
    if (mode) params.set("mode", mode);
    if (paiement) params.set("paiement", paiement);
    setChargement(true);
    void fetch(`/api/admin/commandes?${params}`, { cache: "no-store", signal: controleur.signal })
      .then(async (reponse) => {
        const corps = (await reponse.json()) as { commandes?: Resume[]; total?: number; pages?: number; message?: string };
        if (!reponse.ok) {
          setMessage(corps.message ?? "Les commandes n'ont pas pu être lues.");
          setLignes([]);
          return;
        }
        setMessage("");
        setLignes(corps.commandes ?? []);
        setTotal(corps.total ?? 0);
        setPages(corps.pages ?? 1);
      })
      .catch((erreur: unknown) => {
        if (erreur instanceof DOMException && erreur.name === "AbortError") return;
        setMessage("Les commandes n'ont pas pu être lues.");
      })
      .finally(() => setChargement(false));
    return () => controleur.abort();
  }, [preset, de, a, recherche, statut, restaurant, mode, paiement, page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Commandes</h1>
        <p className="mt-1 text-sm text-charbon/70">{total} commande{total > 1 ? "s" : ""} sur la période.</p>
      </div>
      <form
        className="grid gap-3 rounded-3xl border border-charbon/10 bg-white p-4 md:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setRecherche(q.trim());
        }}
      >
        <label className="text-sm font-semibold">
          Recherche
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Numéro ou nom" className="mt-1 block w-full rounded-xl border border-charbon/15 px-3 py-2" />
        </label>
        <label className="text-sm font-semibold">
          Statut
          <select value={statut} onChange={(event) => { setPage(1); setStatut(event.target.value); }} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2">
            <option value="">Tous</option>
            {statutsCommande.map((item) => <option key={item} value={item}>{libellesStatut[item]}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Restaurant
          <select value={restaurant} onChange={(event) => { setPage(1); setRestaurant(event.target.value); }} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2">
            <option value="">Tous</option>
            {restaurants.map((spot) => <option key={spot.id} value={spot.id}>{spot.city}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Mode
          <select value={mode} onChange={(event) => { setPage(1); setMode(event.target.value); }} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2">
            <option value="">Tous</option>
            <option value="livraison">Livraison</option>
            <option value="emporter">Click & collect</option>
            <option value="surplace">Sur place</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Paiement
          <select value={paiement} onChange={(event) => { setPage(1); setPaiement(event.target.value); }} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2">
            <option value="">Tous</option>
            <option value="paye">Payé</option>
            <option value="en_attente">En attente</option>
            <option value="aucun">Espèces</option>
            <option value="echoue">Échoué</option>
            <option value="annule">Annulé</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className="min-h-11 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">Chercher</button>
          <select value={preset} onChange={(event) => { setPage(1); setPreset(event.target.value); }} className="min-h-11 rounded-full border border-charbon/15 bg-white px-3 text-sm font-semibold">
            <option value="aujourdhui">Aujourd'hui</option>
            <option value="hier">Hier</option>
            <option value="7">7 jours</option>
            <option value="30">30 jours</option>
            <option value="mois">Ce mois</option>
            <option value="perso">Période</option>
          </select>
        </div>
        {preset === "perso" ? (
          <>
            <label className="text-sm font-semibold">Du<input type="date" value={de} onChange={(event) => { setPage(1); setDe(event.target.value); }} className="mt-1 block w-full rounded-xl border border-charbon/15 px-3 py-2" /></label>
            <label className="text-sm font-semibold">Au<input type="date" value={a} onChange={(event) => { setPage(1); setA(event.target.value); }} className="mt-1 block w-full rounded-xl border border-charbon/15 px-3 py-2" /></label>
          </>
        ) : null}
      </form>
      {message ? <p className="text-sm font-semibold text-terracotta">{message}</p> : null}
      {chargement ? <p className="text-sm text-charbon/70">Chargement des commandes…</p> : null}
      {!chargement && lignes.length === 0 ? <p className="rounded-3xl border border-charbon/10 bg-white px-5 py-8">Aucune commande sur cette période.</p> : null}
      {lignes.length > 0 ? (
        <div className="overflow-x-auto rounded-3xl border border-charbon/10 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="text-charbon/60">
              <tr>
                <th className="px-4 py-3 font-semibold">Commande</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Restaurant</th>
                <th className="px-4 py-3 font-semibold">Heure</th>
                <th className="px-4 py-3 font-semibold">Montant</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 font-semibold">Paiement</th>
                <th className="px-4 py-3 font-semibold">Préparation</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((commande) => (
                <tr key={commande.cle} className="border-t border-charbon/10">
                  <td className="px-4 py-3 font-semibold"><Link className="underline" to={`/admin/commandes/${commande.cle}`}>{commande.numero}</Link></td>
                  <td className="px-4 py-3">{commande.nom}</td>
                  <td className="px-4 py-3">{commande.restaurant}</td>
                  <td className="px-4 py-3">{heureCommande(commande.creeLe)}</td>
                  <td className="px-4 py-3">{formatPrice(commande.total)}</td>
                  <td className="px-4 py-3">{libellesMode[commande.fulfillment] ?? commande.fulfillment}</td>
                  <td className="px-4 py-3">{paiementTexte(commande)}</td>
                  <td className="px-4 py-3">{libellesStatut[commande.statut] ?? commande.statut}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {pages > 1 ? (
        <div className="flex items-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((valeur) => valeur - 1)} className="min-h-10 rounded-full bg-white px-4 text-sm font-semibold disabled:opacity-40">Précédent</button>
          <p className="text-sm">Page {page} / {pages}</p>
          <button type="button" disabled={page >= pages} onClick={() => setPage((valeur) => valeur + 1)} className="min-h-10 rounded-full bg-white px-4 text-sm font-semibold disabled:opacity-40">Suivant</button>
        </div>
      ) : null}
    </div>
  );
}

type Detail = Resume & {
  telephone: string;
  adresse: string | null;
  creneauSouhaite: string | null;
  creneauConfirme?: boolean;
  fraisLivraison?: number;
  reglement: string;
  notifications?: { evenement: string; le: string; etat: string; detail: string }[];
  rembourse?: boolean;
  uberLivraisonId?: string;
  lines: { nom: string; quantity: number; prixUnitaire: number; options: { nom: string }[] }[];
  sousTotal: number;
  remise: number;
  historique: { le: string; statut: string; par: string }[];
  stripeSessionId?: string;
  message?: string;
};

export function DetailCommande() {
  const profil = useSessionAdmin();
  const { cle = "" } = useParams();
  const [commande, setCommande] = useState<Detail | null>(null);
  const [message, setMessage] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [annulation, setAnnulation] = useState(false);

  useEffect(() => {
    const controleur = new AbortController();
    void fetch(`/api/admin/commandes/${cle}`, { cache: "no-store", signal: controleur.signal })
      .then(async (reponse) => {
        const corps = (await reponse.json()) as Detail;
        if (!reponse.ok) {
          setMessage(corps.message ?? "Cette commande est introuvable.");
          setCommande(null);
          return;
        }
        setCommande(corps);
      })
      .catch((erreur: unknown) => {
        if (erreur instanceof DOMException && erreur.name === "AbortError") return;
        setMessage("Cette commande est introuvable.");
      });
    return () => controleur.abort();
  }, [cle]);

  async function actionAdmin(adresse: string) {
    if (!commande) return;
    // Les actions financières passent par leurs routes dédiées puis remplacent le détail affiché.
    setEnCours(true);
    setMessage("");
    try {
      const reponse = await fetch(adresse, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cle: commande.cle }) });
      const corps = (await reponse.json()) as Detail;
      if (!reponse.ok) {
        setMessage(corps.message ?? "Ce changement n'est pas possible.");
        return;
      }
      setCommande(corps);
    } catch {
      setMessage("Ce changement n'est pas possible.");
    } finally {
      setEnCours(false);
    }
  }

  async function changer(statut: StatutCommande) {
    if (!commande) return;
    // L’annulation exige une confirmation avant de modifier le cycle de préparation.
    if (statut === "annulee" && !annulation) {
      setAnnulation(true);
      return;
    }
    setEnCours(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/statut", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cle: commande.cle, statut }),
      });
      const corps = (await reponse.json()) as Detail;
      if (!reponse.ok) {
        setMessage(corps.message ?? "Ce changement n'est pas possible.");
        return;
      }
      setCommande(corps);
      setAnnulation(false);
    } catch {
      setMessage("Ce changement n'est pas possible.");
    } finally {
      setEnCours(false);
    }
  }

  if (!commande) return <p className="text-sm">{message || "Chargement de la commande…"}</p>;
  const attente = commande.statut === "en_attente_paiement" || commande.paiement === "en_attente";
  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <Link to="/admin/commandes" className="text-sm font-semibold underline">Retour aux commandes</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-extrabold">{commande.numero}</h1>
          <p className="mt-1 text-sm text-charbon/70">{heureCommande(commande.creeLe)} · {commande.restaurant}</p>
        </div>
        <div className="flex gap-2">
          <a href={`/facture/${commande.cle}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold">Facture</a>
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">Imprimer</button>
        </div>
      </div>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <p className="text-lg font-semibold">{commande.nom}</p>
        <p className="mt-1"><a className="underline" href={`tel:${commande.telephone.replace(/[^\d+]/g, "")}`}>{commande.telephone}</a></p>
        <p className="mt-2"><a className="font-semibold underline" href={`sms:${commande.telephone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(`GAMAUS : ta commande ${commande.numero}.`)}`}>Écrire un SMS</a></p>
        {commande.adresse ? <p className="mt-1">{commande.adresse}</p> : null}
        <p className="mt-3 text-sm">{libellesMode[commande.fulfillment] ?? commande.fulfillment} · {paiementTexte(commande)}</p>
        <p className="mt-1 text-sm text-charbon/70">{commande.creneauSouhaite ? `${commande.creneauConfirme ? "Créneau tenu" : "Créneau souhaité"} : ${commande.creneauSouhaite}.` : "Aucun créneau demandé."}</p>
        {commande.fulfillment === "livraison" && !commande.uberLivraisonId ? <p className="mt-2 text-sm">Course assurée par les livreurs du restaurant.</p> : null}
        {commande.uberLivraisonId ? <p className="mt-2 text-sm">Uber Direct : {commande.uberLivraisonId}</p> : null}
        {commande.stripeSessionId ? <p className="mt-2 text-xs text-charbon/55">Référence Stripe : {commande.stripeSessionId}</p> : null}
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <ul className="space-y-2">
          {commande.lines.map((ligne, index) => (
            <li key={`${ligne.nom}-${index}`} className="flex justify-between gap-3 text-sm">
              <span>{ligne.quantity} × {ligne.nom}{ligne.options.length > 0 ? ` · ${ligne.options.map((option) => option.nom).join(", ")}` : ""}</span>
              <span className="font-semibold">{formatPrice(ligne.prixUnitaire * ligne.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm">Sous-total {formatPrice(commande.sousTotal)}</p>
        {commande.remise > 0 ? <p className="text-sm font-semibold text-terre">Remise click & collect : {formatPrice(commande.remise)}</p> : null}
        {(commande.fraisLivraison ?? 0) > 0 ? <p className="text-sm font-semibold">Frais de course {formatPrice(commande.fraisLivraison ?? 0)}</p> : null}
        {commande.rembourse ? <p className="text-sm font-semibold text-terracotta">Remboursement enregistré.</p> : null}
        <p className="mt-1 font-display text-3xl font-bold">{formatPrice(commande.total)}</p>
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">{libellesStatut[commande.statut] ?? commande.statut}</h2>
        <p className="mt-1 text-sm text-charbon/70">Le paiement ne se change pas ici.</p>
        {message ? <p className="mt-3 text-sm font-semibold text-terracotta">{message}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {commande.reglement === "especes" && !commande.payee ? <button type="button" disabled={enCours} onClick={() => void actionAdmin("/api/admin/especes")} className="min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white disabled:opacity-50">Espèces encaissées</button> : null}
          {(profil.role === "owner" || profil.role === "admin") && commande.payee && commande.stripeSessionId && !commande.rembourse ? <button type="button" disabled={enCours} onClick={() => void actionAdmin("/api/admin/remboursement")} className="min-h-11 rounded-full bg-terracotta px-4 text-sm font-semibold text-white disabled:opacity-50">Rembourser</button> : null}
          {statutsCommande.filter((statut) => statut !== commande.statut && statut !== "en_attente_paiement" && (!attente || statut === "annulee") && (statut !== "en_livraison" || commande.fulfillment === "livraison")).map((statut) => (
            <button key={statut} type="button" disabled={enCours} onClick={() => void changer(statut)} className={`min-h-11 rounded-full px-4 text-sm font-semibold disabled:opacity-50 ${statut === "annulee" && annulation ? "bg-terracotta text-white" : "bg-ivoire"}`}>
              {statut === "annulee" ? (annulation ? "Confirmer l'annulation" : "Annuler") : libellesStatut[statut]}
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">Notifications</h2>
        <p className="mt-2 text-sm text-charbon/70">Le SMS s'écrit depuis le téléphone du restaurant. Le site ne l'envoie pas tout seul.</p>
        {(commande.notifications ?? []).length === 0 ? null : (
          <ul className="mt-3 space-y-2 text-sm">
            {(commande.notifications ?? []).map((note) => <li key={`${note.le}-${note.evenement}`}>{note.evenement} · {note.detail}</li>)}
          </ul>
        )}
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">Historique</h2>
        {commande.historique.length === 0 ? <p className="mt-2 text-sm text-charbon/70">Aucun changement enregistré depuis l'administration.</p> : (
          <ul className="mt-3 space-y-2 text-sm">
            {commande.historique.map((entree) => (
              <li key={`${entree.le}-${entree.statut}`}>{heureCommande(entree.le)} · {libellesStatut[entree.statut] ?? entree.statut} · {entree.par}</li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
