// Administration de la fidélité : barème, récompenses, comptes clients et ajustements de points.
import { useEffect, useState, type FormEvent } from "react";
import { products } from "../../donnees/plats";
import { programmeParDefaut, type ProgrammeFidelite, type RecompenseFidelite } from "../../donnees/fidelite";

type Reglages = {
  livraison: { mode: string; zones: unknown[] };
  distance: { paliers: unknown[] };
  creneaux: { actif: boolean; capacite: number; pasMinutes: number; fermes: string[] };
  promotion: { actif: boolean; pourcent: number };
  fidelite: ProgrammeFidelite;
  message?: string;
};

type CompteAdmin = {
  telephone: string;
  points: number;
  nom: string;
  email: string;
  mouvements: { id: string; le: string; delta: number; detail: string; motif: string }[];
};

type Stats = {
  clients: number;
  pointsDistribues: number;
  pointsUtilises: number;
  soldeTotal: number;
  populaires: { nom: string; fois: number }[];
};

const vide: Reglages = {
  livraison: { mode: "aucun", zones: [] },
  distance: { paliers: [] },
  creneaux: { actif: true, capacite: 4, pasMinutes: 15, fermes: [] },
  promotion: { actif: true, pourcent: 10 },
  fidelite: programmeParDefaut,
};

function entier(valeur: string, min: number, max: number) {
  const nombre = Number(valeur);
  return Number.isInteger(nombre) && nombre >= min && nombre <= max ? nombre : null;
}

export function FideliteAdmin() {
  const [reglages, setReglages] = useState<Reglages>(vide);
  const [pointsParEuro, setPointsParEuro] = useState("1");
  const [bonusEnLigne, setBonusEnLigne] = useState("10");
  const [bonusAvis, setBonusAvis] = useState("5");
  const [bonusAnniversaire, setBonusAnniversaire] = useState("20");
  const [minimumCommande, setMinimumCommande] = useState("0");
  const [expirationJours, setExpirationJours] = useState("0");
  const [exclureFrais, setExclureFrais] = useState(true);
  const [recompenses, setRecompenses] = useState<RecompenseFidelite[]>(programmeParDefaut.recompenses);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [comptes, setComptes] = useState<CompteAdmin[]>([]);
  const [recherche, setRecherche] = useState("");
  const [ajusteTel, setAjusteTel] = useState("");
  const [ajusteDelta, setAjusteDelta] = useState("");
  const [ajusteDetail, setAjusteDetail] = useState("");
  const [detail, setDetail] = useState<CompteAdmin | null>(null);

  async function chargerClients(q = recherche) {
    // La recherche recharge à la fois les comptes visibles et les indicateurs du programme.
    const reponse = await fetch(`/api/admin/fidelite?q=${encodeURIComponent(q)}`, { cache: "no-store" });
    const corps = (await reponse.json()) as { comptes?: CompteAdmin[]; stats?: Stats; message?: string };
    if (!reponse.ok) {
      setMessage(corps.message ?? "Les comptes n'ont pas pu être lus.");
      return;
    }
    setComptes(corps.comptes ?? []);
    setStats(corps.stats ?? null);
  }

  useEffect(() => {
    void fetch("/api/admin/reglages", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: Reglages) => {
        const fidelite = corps.fidelite ?? programmeParDefaut;
        setReglages({ ...vide, ...corps, fidelite });
        setPointsParEuro(String(fidelite.pointsParEuro));
        setBonusEnLigne(String(fidelite.bonusEnLigne));
        setBonusAvis(String(fidelite.bonusAvis));
        setBonusAnniversaire(String(fidelite.bonusAnniversaire));
        setMinimumCommande(String(fidelite.minimumCommande ?? 0));
        setExpirationJours(String(fidelite.expirationJours ?? 0));
        setExclureFrais(fidelite.exclureFraisLivraison !== false);
        setRecompenses(fidelite.recompenses.map((recompense) => ({ ...recompense, actif: recompense.actif !== false })));
      })
      .catch(() => setMessage("Le programme n'a pas pu être lu."));
    void chargerClients("").catch(() => undefined);
  }, []);

  function changerRecompense(index: number, champ: keyof RecompenseFidelite, valeur: string | boolean) {
    setRecompenses((liste) => liste.map((recompense, position) => {
      if (position !== index) return recompense;
      if (champ === "points") return { ...recompense, points: Number(valeur) };
      if (champ === "actif") return { ...recompense, actif: Boolean(valeur) };
      if (champ === "productId") return { ...recompense, productId: String(valeur) || undefined };
      return { ...recompense, [champ]: valeur };
    }));
  }

  async function enregistrer(event: FormEvent) {
    event.preventDefault();
    // Le barème est contrôlé avant d’être regroupé avec les autres réglages du site.
    const euro = entier(pointsParEuro, 0, 10);
    const ligne = entier(bonusEnLigne, 0, 100);
    const avis = entier(bonusAvis, 0, 100);
    const anniversaire = entier(bonusAnniversaire, 0, 100);
    const expiration = entier(expirationJours, 0, 3650);
    const minimum = Number(minimumCommande.replace(",", "."));
    if (euro == null || ligne == null || avis == null || anniversaire == null || expiration == null || !Number.isFinite(minimum) || minimum < 0 || minimum > 200) {
      setMessage("Vérifie les nombres du barème.");
      return;
    }
    const nettoyees = recompenses.map((recompense, index) => ({
      id: recompense.id || `palier-${index + 1}`,
      points: Number(recompense.points),
      nom: recompense.nom.trim(),
      detail: recompense.detail.trim(),
      actif: recompense.actif !== false,
      ...(recompense.productId ? { productId: recompense.productId } : {}),
    }));
    if (nettoyees.some((recompense) => !Number.isInteger(recompense.points) || recompense.points < 1 || recompense.points > 5000 || recompense.nom.length < 2)) {
      setMessage("Chaque récompense a un nom et un palier entre 1 et 5 000 points.");
      return;
    }
    setEnvoi(true);
    setMessage("");
    const fidelite: ProgrammeFidelite = {
      actif: reglages.fidelite.actif,
      pointsParEuro: euro,
      bonusEnLigne: ligne,
      bonusAvis: avis,
      bonusAnniversaire: anniversaire,
      minimumCommande: Math.round(minimum * 100) / 100,
      exclureFraisLivraison: exclureFrais,
      expirationJours: expiration,
      recompenses: nettoyees,
    };
    try {
      const reponse = await fetch("/api/admin/reglages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...reglages, fidelite }),
      });
      const corps = (await reponse.json()) as Reglages;
      if (!reponse.ok) {
        setMessage(corps.message ?? "Le programme n'a pas été enregistré.");
        return;
      }
      const recu = corps.fidelite ?? fidelite;
      setReglages({ ...vide, ...corps, fidelite: recu });
      setRecompenses(recu.recompenses.map((recompense) => ({ ...recompense })));
      setMessage("Programme enregistré.");
    } catch {
      setMessage("Le programme n'a pas été enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  async function ajuster(event: FormEvent) {
    event.preventDefault();
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/fidelite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ telephone: ajusteTel, delta: Number(ajusteDelta), detail: ajusteDetail }),
      });
      const corps = (await reponse.json()) as { compte?: CompteAdmin; stats?: Stats; message?: string };
      if (!reponse.ok) {
        setMessage(corps.message ?? "Ajustement refusé.");
        return;
      }
      setDetail(corps.compte ?? null);
      setStats(corps.stats ?? null);
      setAjusteDelta("");
      setAjusteDetail("");
      setMessage("Solde mis à jour.");
      await chargerClients();
    } catch {
      setMessage("Ajustement impossible.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="font-display text-4xl">Programme de fidélité</h1>
        <p className="mt-3 text-base leading-relaxed text-charbon/70">
          Barème, récompenses et soldes clients. Les points sont crédités côté serveur après paiement confirmé.
        </p>
      </div>

      {stats ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Clients" valeur={String(stats.clients)} />
          <Stat label="Points distribués" valeur={String(stats.pointsDistribues)} />
          <Stat label="Points utilisés" valeur={String(stats.pointsUtilises)} />
          <Stat label="Solde total" valeur={String(stats.soldeTotal)} />
        </div>
      ) : null}

      <form onSubmit={(event) => void enregistrer(event)} className="space-y-8 rounded-3xl bg-white px-6 py-6">
        <div className="flex gap-2">
          <button type="button" onClick={() => setReglages({ ...reglages, fidelite: { ...reglages.fidelite, actif: true } })} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${reglages.fidelite.actif ? "bg-charbon text-ivoire" : "bg-ivoire"}`}>Ouvert</button>
          <button type="button" onClick={() => setReglages({ ...reglages, fidelite: { ...reglages.fidelite, actif: false } })} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${reglages.fidelite.actif ? "bg-ivoire" : "bg-charbon text-ivoire"}`}>En pause</button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Champ label="Points pour 1 €" valeur={pointsParEuro} onChange={setPointsParEuro} />
          <Champ label="Bonus paiement en ligne" valeur={bonusEnLigne} onChange={setBonusEnLigne} />
          <Champ label="Bonus avis Google" valeur={bonusAvis} onChange={setBonusAvis} />
          <Champ label="Bonus anniversaire" valeur={bonusAnniversaire} onChange={setBonusAnniversaire} />
          <Champ label="Minimum commande (€)" valeur={minimumCommande} onChange={setMinimumCommande} />
          <Champ label="Expiration (jours, 0 = jamais)" valeur={expirationJours} onChange={setExpirationJours} />
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={exclureFrais} onChange={(event) => setExclureFrais(event.target.checked)} />
          Exclure les frais de livraison du cumul
        </label>

        <div className="space-y-3">
          <p className="text-sm font-semibold">Récompenses</p>
          {recompenses.map((recompense, index) => (
            <div key={recompense.id || index} className="grid gap-2 rounded-2xl bg-ivoire px-3 py-3 lg:grid-cols-[5.5rem_1fr_1fr_1fr_auto]">
              <label className="text-xs font-semibold text-charbon/70">
                Points
                <input inputMode="numeric" value={Number.isFinite(recompense.points) ? String(recompense.points) : ""} onChange={(event) => changerRecompense(index, "points", event.target.value)} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2 text-base" />
              </label>
              <label className="text-xs font-semibold text-charbon/70">
                Nom
                <input value={recompense.nom} onChange={(event) => changerRecompense(index, "nom", event.target.value)} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2 text-base" />
              </label>
              <label className="text-xs font-semibold text-charbon/70">
                Détail
                <input value={recompense.detail} onChange={(event) => changerRecompense(index, "detail", event.target.value)} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2 text-base" />
              </label>
              <label className="text-xs font-semibold text-charbon/70">
                Produit (optionnel)
                <select value={recompense.productId ?? ""} onChange={(event) => changerRecompense(index, "productId", event.target.value)} className="mt-1 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-2 text-base">
                  <option value="">Aucun</option>
                  {products.map((produit) => (
                    <option key={produit.id} value={produit.id}>{produit.name}</option>
                  ))}
                </select>
              </label>
              <div className="flex items-end gap-2 pb-1">
                <label className="inline-flex min-h-10 items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={recompense.actif !== false} onChange={(event) => changerRecompense(index, "actif", event.target.checked)} />
                  Active
                </label>
                <button type="button" onClick={() => setRecompenses((liste) => liste.filter((_, position) => position !== index))} className="text-sm font-semibold text-terracotta">Retirer</button>
              </div>
            </div>
          ))}
          {recompenses.length < 8 ? (
            <button
              type="button"
              onClick={() => setRecompenses((liste) => [...liste, { id: `palier-${Date.now()}`, points: (liste.at(-1)?.points ?? 0) + 50, nom: "", detail: "", actif: true }])}
              className="min-h-11 rounded-full bg-ivoire px-4 text-sm font-semibold"
            >
              Ajouter une récompense
            </button>
          ) : null}
        </div>

        {message ? <p className="text-sm font-semibold">{message}</p> : null}
        <button type="submit" disabled={envoi} className="min-h-11 rounded-full bg-vert px-5 text-sm font-semibold text-white disabled:opacity-60">
          {envoi ? "Enregistrement…" : "Enregistrer le programme"}
        </button>
      </form>

      <section className="space-y-4 rounded-3xl bg-white px-6 py-6">
        <h2 className="font-display text-2xl font-bold">Clients fidélité</h2>
        <div className="flex flex-wrap gap-2">
          <input value={recherche} onChange={(event) => setRecherche(event.target.value)} placeholder="Téléphone, nom…" className="min-h-11 min-w-[14rem] flex-1 rounded-xl border border-charbon/15 px-3" />
          <button type="button" onClick={() => void chargerClients()} className="min-h-11 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">Chercher</button>
        </div>
        <ul className="divide-y divide-charbon/10">
          {comptes.map((compte) => (
            <li key={compte.telephone} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{compte.nom || "Client"} · {compte.telephone}</p>
                <p className="text-sm text-charbon/65">{compte.points} points</p>
              </div>
              <button type="button" className="text-sm font-semibold underline" onClick={() => { setDetail(compte); setAjusteTel(compte.telephone); }}>Voir</button>
            </li>
          ))}
        </ul>

        <form onSubmit={(event) => void ajuster(event)} className="grid gap-3 rounded-2xl bg-ivoire p-4 sm:grid-cols-4">
          <Champ label="Téléphone" valeur={ajusteTel} onChange={setAjusteTel} />
          <Champ label="Delta (+/−)" valeur={ajusteDelta} onChange={setAjusteDelta} />
          <label className="block text-sm font-semibold sm:col-span-2">
            Justification
            <input value={ajusteDetail} onChange={(event) => setAjusteDetail(event.target.value)} required className="mt-2 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-3" />
          </label>
          <button type="submit" disabled={envoi} className="min-h-11 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire disabled:opacity-60 sm:col-span-4 sm:w-fit">Créditer / débiter</button>
        </form>

        {detail ? (
          <div className="rounded-2xl border border-charbon/10 p-4">
            <p className="font-semibold">{detail.nom || "Client"} · {detail.telephone} · {detail.points} pts</p>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto text-sm">
              {detail.mouvements.map((mouvement) => (
                <li key={mouvement.id} className="flex justify-between gap-3">
                  <span>{mouvement.detail}</span>
                  <span className="font-semibold tabular-nums">{mouvement.delta >= 0 ? "+" : ""}{mouvement.delta}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {stats?.populaires?.length ? (
          <div>
            <p className="text-sm font-semibold">Récompenses populaires</p>
            <ul className="mt-2 text-sm text-charbon/70">
              {stats.populaires.map((item) => (
                <li key={item.nom}>{item.nom} · {item.fois}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function Champ({ label, valeur, onChange }: { label: string; valeur: string; onChange: (valeur: string) => void }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input inputMode="decimal" value={valeur} onChange={(event) => onChange(event.target.value)} className="mt-2 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-3 text-lg" />
    </label>
  );
}

function Stat({ label, valeur }: { label: string; valeur: string }) {
  return (
    <div className="rounded-3xl bg-white px-5 py-4">
      <p className="text-sm text-charbon/55">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold">{valeur}</p>
    </div>
  );
}
