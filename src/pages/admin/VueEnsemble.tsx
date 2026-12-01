// Tableau de bord administratif : synthèse des commandes, encaissements et tendances de la période.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../../outils/prix";
import { CourbeJours } from "./CourbeJours";
import { useSessionAdmin } from "./session";

type Resume = {
  cle: string;
  numero: string;
  nom: string;
  restaurant: string;
  creeLe: string;
  total: number;
  fulfillment: string;
  paiement: string;
  payee: boolean;
  statut: string;
};

type Vue = {
  chiffres: boolean;
  encaissements: number | null;
  commandes: number;
  panierMoyen: number | null;
  comptes: { attentePaiement: number; recues: number; preparation: number; pretes: number; enLivraison: number; remises: number; annulees: number };
  clients: number;
  nouveauxClients: number;
  remboursements: number | null;
  jours: { jour: string; commandes: number; encaissements: number }[];
  statuts: { statut: string; nombre: number }[];
  modes: { mode: string; nombre: number }[];
  plats: { nom: string; quantite: number }[];
  categories: { nom: string; quantite: number }[];
  heures: { heure: number; nombre: number }[];
  recentes: Resume[];
  alertes: { texte: string }[];
  periode: { de: string; a: string };
  message?: string;
};

const presets = [
  { id: "aujourdhui", label: "Aujourd'hui" },
  { id: "hier", label: "Hier" },
  { id: "7", label: "7 jours" },
  { id: "30", label: "30 jours" },
  { id: "mois", label: "Ce mois" },
];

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

function argent(valeur: number) {
  return formatPrice(valeur);
}

function heureCommande(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

export function VueEnsemble({ titre = "Vue d'ensemble" }: { titre?: string }) {
  const profil = useSessionAdmin();
  const [preset, setPreset] = useState("7");
  const [de, setDe] = useState("");
  const [a, setA] = useState("");
  const [vue, setVue] = useState<Vue | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controleur = new AbortController();
    // La période choisie est calculée côté serveur pour garder tous les indicateurs alignés.
    const params = new URLSearchParams({ preset });
    if (preset === "perso" && de && a) {
      params.set("de", de);
      params.set("a", a);
    }
    void fetch(`/api/admin/vue?${params}`, { cache: "no-store", signal: controleur.signal })
      .then(async (reponse) => {
        const corps = (await reponse.json()) as Vue;
        if (!reponse.ok) {
          setMessage(corps.message ?? "Les chiffres n'ont pas pu être lus.");
          setVue(null);
          return;
        }
        setMessage("");
        setVue(corps);
      })
      .catch((erreur: unknown) => {
        if (erreur instanceof DOMException && erreur.name === "AbortError") return;
        setMessage("Les chiffres n'ont pas pu être lus.");
      });
    return () => controleur.abort();
  }, [preset, de, a]);

  const detail = titre === "Statistiques";
  const enCours = vue ? vue.comptes.recues + vue.comptes.preparation + vue.comptes.pretes + vue.comptes.enLivraison : 0;
  const chiffresCles = vue
    ? [
        ...(profil.chiffres ? [{ label: "Encaissé", valeur: vue.encaissements == null ? "—" : argent(vue.encaissements) }] : []),
        { label: "Commandes", valeur: String(vue.commandes) },
        ...(detail
          ? [
              ...(profil.chiffres ? [{ label: "Panier moyen", valeur: vue.panierMoyen == null ? "—" : argent(vue.panierMoyen) }] : []),
              { label: "Clients", valeur: String(vue.clients) },
            ]
          : [{ label: "En cours", valeur: String(enCours) }]),
      ]
    : [];
  const etapes = vue
    ? [
        { label: "Reçues", nombre: vue.comptes.recues },
        { label: "En préparation", nombre: vue.comptes.preparation },
        { label: "Prêtes", nombre: vue.comptes.pretes },
        { label: "En livraison", nombre: vue.comptes.enLivraison },
      ].filter((etape) => etape.nombre > 0)
    : [];
  const aSuivre = vue ? vue.alertes.filter((alerte) => !alerte.texte.startsWith("Le stock") && !alerte.texte.startsWith("Les remboursements")) : [];

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl font-extrabold">{titre}</h1>
          <p className="mt-2 text-sm text-charbon/60">{detail ? "Le détail de la période. Heures de Paris." : "L'encaissé compte seulement les commandes payées."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((item) => (
            <button key={item.id} type="button" onClick={() => setPreset(item.id)} className={`min-h-10 rounded-full px-3 text-sm font-semibold ${preset === item.id ? "bg-charbon text-ivoire" : "bg-white text-charbon"}`}>
              {item.label}
            </button>
          ))}
          <button type="button" onClick={() => setPreset("perso")} className={`min-h-10 rounded-full px-3 text-sm font-semibold ${preset === "perso" ? "bg-charbon text-ivoire" : "bg-white text-charbon"}`}>
            Période
          </button>
        </div>
      </div>
      {preset === "perso" ? (
        <div className="flex flex-wrap gap-3">
          <label className="text-sm font-semibold">
            Du
            <input type="date" value={de} onChange={(event) => setDe(event.target.value)} className="mt-1 block rounded-xl border border-charbon/15 bg-white px-3 py-2" />
          </label>
          <label className="text-sm font-semibold">
            Au
            <input type="date" value={a} onChange={(event) => setA(event.target.value)} className="mt-1 block rounded-xl border border-charbon/15 bg-white px-3 py-2" />
          </label>
        </div>
      ) : null}
      {message ? <p className="rounded-2xl bg-terracotta/10 px-4 py-3 text-sm font-semibold text-terracotta">{message}</p> : null}
      {!vue && !message ? <p className="text-sm text-charbon/70">Chargement des commandes…</p> : null}
      {vue && vue.commandes === 0 ? <p className="rounded-3xl border border-charbon/10 bg-white px-6 py-10 text-lg">Aucune commande sur cette période.</p> : null}
      {vue && vue.commandes > 0 ? (
        <>
          <div className={`grid gap-4 ${chiffresCles.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {chiffresCles.map((carte) => (
              <article key={carte.label} className="rounded-3xl bg-white px-6 py-6">
                <p className="text-sm text-charbon/55">{carte.label}</p>
                <p className="mt-2 font-display text-4xl font-bold tracking-tight">{carte.valeur}</p>
              </article>
            ))}
          </div>
          {detail ? (
            <div className="space-y-4">
              <section className="rounded-3xl bg-white px-5 py-5 sm:px-6">
                <CourbeJours jours={vue.jours} chiffres={profil.chiffres} />
              </section>
              <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-3xl bg-white p-6">
                <h2 className="font-display text-2xl font-bold">Modes</h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {vue.modes.filter((mode) => mode.nombre > 0).map((mode) => (
                    <li key={mode.mode} className="flex items-center justify-between">
                      <span>{libellesMode[mode.mode] ?? mode.mode}</span>
                      <span className="font-semibold">{mode.nombre}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-3xl bg-white p-6">
                <h2 className="font-display text-2xl font-bold">Plats les plus demandés</h2>
                {vue.plats.length === 0 ? <p className="mt-3 text-sm text-charbon/70">Aucun plat vendu sur cette période.</p> : (
                  <ul className="mt-4 space-y-3 text-sm">
                    {vue.plats.map((plat) => (
                      <li key={plat.nom} className="flex items-center justify-between gap-3">
                        <span>{plat.nom}</span>
                        <span className="font-semibold">{plat.quantite}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              </div>
            </div>
          ) : (
            <>
              <section>
                <div className="flex items-end justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold">En cuisine</h2>
                  <Link to="/admin/cuisine" className="text-sm font-semibold underline">Ouvrir l'écran</Link>
                </div>
                {etapes.length === 0 ? <p className="mt-3 text-sm text-charbon/60">Rien en cours de préparation.</p> : (
                  <ul className="mt-4 flex flex-wrap gap-3">
                    {etapes.map((etape) => (
                      <li key={etape.label} className="rounded-full bg-white px-4 py-2 text-sm">
                        <span className="text-charbon/60">{etape.label}</span>
                        <span className="ml-2 font-semibold">{etape.nombre}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {aSuivre.length > 0 ? <p className="mt-4 text-sm text-charbon/70">{aSuivre.map((alerte) => alerte.texte).join(" ")}</p> : null}
              </section>
              <section>
                <div className="mb-4 flex items-end justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold">Dernières commandes</h2>
                  <Link to="/admin/commandes" className="text-sm font-semibold underline">Toute la liste</Link>
                </div>
                <ul className="divide-y divide-charbon/10 overflow-hidden rounded-3xl bg-white">
                  {vue.recentes.slice(0, 5).map((commande) => (
                    <li key={commande.cle}>
                      <Link to={`/admin/commandes/${commande.cle}`} className="flex flex-col gap-1 px-5 py-4 hover:bg-charbon/[0.03] sm:flex-row sm:items-center sm:justify-between">
                        <span>
                          <span className="block font-semibold">{commande.numero}</span>
                          <span className="mt-0.5 block text-sm text-charbon/60">{commande.nom} · {commande.restaurant}</span>
                        </span>
                        <span className="text-right text-sm">
                          <span className="block font-semibold">{libellesStatut[commande.statut] ?? commande.statut}</span>
                          <span className="mt-0.5 block text-charbon/60">
                            {libellesMode[commande.fulfillment] ?? commande.fulfillment}
                            {profil.chiffres ? ` · ${argent(commande.total)}` : ""}
                            {" · "}
                            {heureCommande(commande.creeLe)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
