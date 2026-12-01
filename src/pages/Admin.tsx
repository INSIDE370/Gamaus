// Coquille de l’administration : session, navigation par rôle et routage des outils métier.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { DetailCommande, ListeCommandes } from "./admin/CommandesAdmin";
import { AccesRubrique, RubriqueAdmin, rubriquesAdmin } from "./admin/Rubriques";
import { CategoriesAdmin, ProduitsAdmin } from "./admin/CarteAdmin";
import { AvisAdmin } from "./admin/AvisAdmin";
import { ClientsAdmin, JournalAdmin, NotificationsAdmin, PaiementsAdmin, ParametresAdmin } from "./admin/Lectures";
import { EquipeAdmin } from "./admin/EquipeAdmin";
import { RestaurantsAdmin } from "./admin/RestaurantsAdmin";
import { SessionAdmin, rolesAdmin, type ProfilAdmin } from "./admin/session";
import { ReglagesLivraison } from "./admin/ReglagesLivraison";
import { FideliteAdmin } from "./admin/FideliteAdmin";
import { PromotionsAdmin } from "./admin/Promotions";
import { VueEnsemble } from "./admin/VueEnsemble";
import { KitchenPage } from "./Cuisine";

const groupesNavigation = [
  {
    titre: "Activité",
    liens: [
      { vers: "/admin", fin: true, label: "Vue d'ensemble", equipe: true },
      { vers: "/admin/commandes", fin: false, label: "Commandes", equipe: true },
      { vers: "/admin/cuisine", fin: false, label: "Cuisine", equipe: true },
      { vers: "/admin/paiements", fin: false, label: "Paiements", equipe: false },
      { vers: "/admin/statistiques", fin: false, label: "Statistiques", equipe: false },
    ],
  },
  {
    titre: "La carte",
    liens: [
      { vers: "/admin/produits", fin: false, label: "Produits", equipe: false },
      { vers: "/admin/categories", fin: false, label: "Catégories", equipe: false },
      { vers: "/admin/restaurants", fin: false, label: "Restaurants", equipe: false },
    ],
  },
  {
    titre: "Les clients",
    liens: [
      { vers: "/admin/clients", fin: false, label: "Clients", equipe: false },
      { vers: "/admin/avis", fin: false, label: "Avis", equipe: false },
      { vers: "/admin/fidelite", fin: false, label: "Fidélité", equipe: false },
      { vers: "/admin/promotions", fin: false, label: "Promotions", equipe: false },
    ],
  },
  {
    titre: "Réglages",
    liens: [
      { vers: "/admin/livraison", fin: false, label: "Livraison", equipe: false },
      { vers: "/admin/notifications", fin: false, label: "Notifications", equipe: false },
      { vers: "/admin/parametres", fin: false, label: "Paramètres", equipe: false },
      { vers: "/admin/utilisateurs", fin: false, label: "Équipe", equipe: false },
      { vers: "/admin/journal", fin: false, label: "Journal", equipe: false },
    ],
  },
];

function LienNav({ vers, fin, label, onClick }: { vers: string; fin: boolean; label: string; onClick?: () => void }) {
  return (
    <NavLink
      to={vers}
      end={fin}
      onClick={onClick}
      className={({ isActive }) => `block rounded-xl px-3 py-2 text-sm font-medium leading-5 ${isActive ? "bg-safran font-semibold text-charbon" : "text-ivoire/80 hover:bg-white/10 hover:text-ivoire"}`}
    >
      {label}
    </NavLink>
  );
}

function MenuAdmin({ profil, onClick }: { profil: ProfilAdmin; onClick?: () => void }) {
  const groupes = groupesNavigation
    .map((groupe) => ({
      ...groupe,
      liens: groupe.liens.filter((lien) => profil.role !== "staff" || lien.equipe),
    }))
    .filter((groupe) => groupe.liens.length > 0);
  return (
    <nav className="flex flex-col gap-6">
      {groupes.map((groupe) => (
        <div key={groupe.titre}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivoire/45">{groupe.titre}</p>
          <div className="flex flex-col gap-0.5">
            {groupe.liens.map((lien) => (
              <LienNav key={lien.vers} vers={lien.vers} fin={lien.fin} label={lien.label} onClick={onClick} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Annonces() {
  const [texte, setTexte] = useState("");
  const vues = useRef(new Set<string>());
  const pret = useRef(false);

  useEffect(() => {
    let ignore = false;
    // La première lecture initialise la référence, les suivantes annoncent les nouvelles commandes.
    const lire = async () => {
      try {
        const reponse = await fetch("/api/admin/commandes?preset=aujourdhui", { cache: "no-store" });
        if (!reponse.ok) return;
        const corps = (await reponse.json()) as { commandes?: { cle: string; numero: string }[] };
        const commandes = corps.commandes ?? [];
        if (!pret.current) {
          for (const commande of commandes) vues.current.add(commande.cle);
          pret.current = true;
          return;
        }
        const neuves = commandes.filter((commande) => !vues.current.has(commande.cle));
        for (const commande of neuves) vues.current.add(commande.cle);
        if (ignore || neuves.length === 0) return;
        const message = neuves.length === 1 ? `Nouvelle commande ${neuves[0].numero}.` : `${neuves.length} nouvelles commandes.`;
        setTexte(message);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification("GAMAUS", { body: message });
        }
      } catch {
        return;
      }
    };
    void lire();
    const timer = window.setInterval(() => void lire(), 20000);
    return () => {
      ignore = true;
      window.clearInterval(timer);
    };
  }, []);

  if (!texte) return null;
  return <p className="mb-4 rounded-2xl bg-safran px-4 py-3 text-sm font-semibold">{texte}</p>;
}

function Coquille({ profil, onSortie }: { profil: ProfilAdmin; onSortie: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <SessionAdmin.Provider value={profil}>
      <div className="admin-ecran min-h-screen bg-ivoire text-charbon md:grid md:grid-cols-[16.5rem_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col bg-charbon text-ivoire md:flex">
          <Link to="/admin" className="flex items-center gap-3 px-5 pb-4 pt-6">
            <img src="/logo-gamaus.png" alt="Logo GAMAUS" className="h-11 w-11 rounded-full bg-ivoire" />
            <span className="font-display text-2xl font-extrabold tracking-tight">GAMAUS</span>
          </Link>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6 [scrollbar-color:#3a342c_transparent] [scrollbar-width:thin]">
            <MenuAdmin profil={profil} />
          </div>
        </aside>
        <div className="min-w-0">
          <header className="flex items-center justify-between gap-3 border-b border-charbon/10 px-4 py-3">
            <button type="button" aria-label="Menu" className="inline-flex h-11 w-11 flex-col items-center justify-center gap-1.5 md:hidden" onClick={() => setOuvert(true)}>
              <span className="block h-0.5 w-6 rounded-full bg-charbon" />
              <span className="block h-0.5 w-6 rounded-full bg-charbon" />
              <span className="block h-0.5 w-6 rounded-full bg-charbon" />
            </button>
            <p className="hidden text-sm md:block">
              <span className="font-semibold">{profil.nom}</span>
              <span className="text-charbon/60"> · {rolesAdmin[profil.role]} · {profil.email}</span>
            </p>
            <div className="ml-auto flex items-center gap-2">
              <a href="/" className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold">Site public</a>
              <button type="button" onClick={onSortie} className="inline-flex min-h-11 items-center rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">Déconnecter</button>
            </div>
          </header>
          <main className="px-4 py-6 md:px-8">
            <Annonces />
            <Routes>
              <Route index element={<VueEnsemble />} />
              <Route path="commandes" element={<ListeCommandes />} />
              <Route path="commandes/:cle" element={<DetailCommande />} />
              <Route path="cuisine" element={<KitchenPage dansAdmin />} />
              <Route path="livraison" element={<AccesRubrique><ReglagesLivraison /></AccesRubrique>} />
              <Route path="produits" element={<AccesRubrique><ProduitsAdmin /></AccesRubrique>} />
              <Route path="categories" element={<AccesRubrique><CategoriesAdmin /></AccesRubrique>} />
              <Route path="restaurants" element={<AccesRubrique><RestaurantsAdmin /></AccesRubrique>} />
              <Route path="clients" element={<AccesRubrique><ClientsAdmin /></AccesRubrique>} />
              <Route path="paiements" element={<AccesRubrique><PaiementsAdmin /></AccesRubrique>} />
              <Route path="statistiques" element={<AccesRubrique><VueEnsemble titre="Statistiques" /></AccesRubrique>} />
              <Route path="avis" element={<AccesRubrique><AvisAdmin /></AccesRubrique>} />
              <Route path="notifications" element={<AccesRubrique><NotificationsAdmin /></AccesRubrique>} />
              <Route path="parametres" element={<AccesRubrique><ParametresAdmin /></AccesRubrique>} />
              <Route path="utilisateurs" element={<AccesRubrique><EquipeAdmin /></AccesRubrique>} />
              <Route path="journal" element={<AccesRubrique><JournalAdmin /></AccesRubrique>} />
              <Route path="promotions" element={<AccesRubrique><PromotionsAdmin /></AccesRubrique>} />
              <Route path="fidelite" element={<AccesRubrique><FideliteAdmin /></AccesRubrique>} />
              {rubriquesAdmin.filter((rubrique) => !["livraison", "produits", "categories", "restaurants", "clients", "paiements", "statistiques", "avis", "notifications", "parametres", "utilisateurs", "journal", "promotions", "fidelite"].includes(rubrique.chemin)).map((rubrique) => (
                <Route key={rubrique.chemin} path={rubrique.chemin} element={<RubriqueAdmin chemin={rubrique.chemin} />} />
              ))}
            </Routes>
          </main>
        </div>
        {ouvert ? (
          <div className="fixed inset-0 z-40 bg-charbon/50 md:hidden" onClick={() => setOuvert(false)}>
            <div className="flex h-full w-72 flex-col bg-charbon text-ivoire" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between px-5 pb-4 pt-6">
                <span className="font-display text-2xl font-extrabold tracking-tight">GAMAUS</span>
                <button type="button" className="min-h-11 px-2 text-sm font-semibold" onClick={() => setOuvert(false)}>Fermer</button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                <MenuAdmin profil={profil} onClick={() => setOuvert(false)} />
              </div>
              <p className="border-t border-white/10 px-5 py-4 text-sm text-ivoire/70">{profil.email}</p>
            </div>
          </div>
        ) : null}
      </div>
    </SessionAdmin.Provider>
  );
}

function Connexion({ message, onOk }: { message: string; onOk: (profil: ProfilAdmin) => void }) {
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState(message);
  const [envoi, setEnvoi] = useState(false);

  async function entrer(event: FormEvent) {
    event.preventDefault();
    setEnvoi(true);
    setErreur("");
    try {
      const reponse = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, motDePasse }),
      });
      const corps = (await reponse.json()) as ProfilAdmin & { message?: string };
      if (!reponse.ok) {
        setErreur(corps.message ?? "Ces identifiants n'ouvrent pas l'administration.");
        return;
      }
      onOk(corps);
    } catch {
      setErreur("L'administration n'a pas répondu.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="admin-ecran flex min-h-screen items-center justify-center bg-ivoire px-4">
      <form onSubmit={(event) => void entrer(event)} className="w-full max-w-md rounded-[2rem] border border-charbon/10 bg-white p-6 shadow-carte">
        <img src="/logo-gamaus.png" alt="Logo GAMAUS" className="h-16 w-16 rounded-full" />
        <h1 className="mt-4 font-display text-4xl font-extrabold">Administration</h1>
        <p className="mt-2 text-sm text-charbon/70">Réservé à l'équipe GAMAUS.</p>
        {erreur ? <p className="mt-4 rounded-2xl bg-terracotta/10 px-3 py-2 text-sm font-semibold text-terracotta">{erreur}</p> : null}
        <label className="mt-5 block text-sm font-semibold">
          E-mail
          <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required className="mt-1 block w-full rounded-xl border border-charbon/15 px-3 py-3" />
        </label>
        <label className="mt-3 block text-sm font-semibold">
          Mot de passe
          <input type="password" autoComplete="current-password" value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} required minLength={8} className="mt-1 block w-full rounded-xl border border-charbon/15 px-3 py-3" />
        </label>
        <button type="submit" disabled={envoi} className="mt-5 min-h-12 w-full rounded-full bg-vert text-sm font-semibold text-white disabled:opacity-60">
          {envoi ? "Vérification…" : "Entrer"}
        </button>
      </form>
    </div>
  );
}

export function AdminPage() {
  const naviguer = useNavigate();
  const [etat, setEtat] = useState<"chargement" | "invite" | "ouvert">("chargement");
  const [profil, setProfil] = useState<ProfilAdmin | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    document.title = "Administration · GAMAUS";
    let robots = document.querySelector('meta[name="robots"]');
    const cree = !robots;
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.append(robots);
    }
    const precedent = robots.getAttribute("content");
    robots.setAttribute("content", "noindex");
    return () => {
      if (cree) robots?.remove();
      else if (precedent) robots?.setAttribute("content", precedent);
    };
  }, []);

  useEffect(() => {
    const controleur = new AbortController();
    const delai = window.setTimeout(() => controleur.abort(), 8000);
    void fetch("/api/admin/moi", { cache: "no-store", signal: controleur.signal })
      .then(async (reponse) => {
        const corps = (await reponse.json()) as ProfilAdmin & { message?: string };
        if (reponse.ok) {
          setProfil(corps);
          setEtat("ouvert");
          return;
        }
        setMessage(reponse.status === 503 ? (corps.message ?? "L'administration n'est pas ouverte.") : "");
        setEtat("invite");
      })
      .catch((erreur: unknown) => {
        if (erreur instanceof DOMException && erreur.name === "AbortError") {
          setEtat((actuel) => (actuel === "chargement" ? "invite" : actuel));
          return;
        }
        setMessage("L'administration n'a pas répondu.");
        setEtat("invite");
      })
      .finally(() => window.clearTimeout(delai));
    return () => controleur.abort();
  }, []);

  async function sortir() {
    await fetch("/api/admin/sortie", { method: "POST" });
    setProfil(null);
    setEtat("invite");
    naviguer("/admin");
  }

  if (etat === "chargement") return <p className="min-h-screen bg-ivoire px-6 py-16 text-sm">Ouverture de l'administration…</p>;
  if (etat === "invite" || !profil) return <Connexion message={message} onOk={(suivant) => { setProfil(suivant); setEtat("ouvert"); }} />;
  return <Coquille profil={profil} onSortie={() => void sortir()} />;
}
