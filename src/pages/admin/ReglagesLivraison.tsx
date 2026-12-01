// Réglages de livraison : tarifs, zones, distances et capacité des créneaux.
import { useEffect, useState } from "react";
import { spots } from "../../donnees/lieux";
import { useSessionAdmin } from "./session";

type Zone = { id: string; restaurantId: string; nom: string; codesPostaux: string[]; frais: number; actif: boolean };
type Reglages = {
  livraison: { mode: "aucun" | "zones" | "distance"; zones: Zone[] };
  distance: { paliers: { jusquaKm: number; frais: number }[]; euroParKm: number; kmMax: number };
  creneaux: { actif: boolean; capacite: number; pasMinutes: number; fermes: string[]; ajoutes: string[] };
  promotion?: { actif: boolean; pourcent: number };
  uber?: boolean;
  message?: string;
};

const vide: Reglages = { livraison: { mode: "aucun", zones: [] }, distance: { paliers: [], euroParKm: 0, kmMax: 8 }, creneaux: { actif: true, capacite: 4, pasMinutes: 15, fermes: [], ajoutes: [] }, promotion: { actif: true, pourcent: 10 } };

export function ReglagesLivraison() {
  const profil = useSessionAdmin();
  const [reglages, setReglages] = useState<Reglages>(vide);
  const [message, setMessage] = useState("");
  const [nom, setNom] = useState("");
  const [codes, setCodes] = useState("");
  const [frais, setFrais] = useState("");
  const [restaurantId, setRestaurantId] = useState(spots[0]?.id ?? "");
  const [km, setKm] = useState("");
  const [fraisKm, setFraisKm] = useState("");
  const [euroKm, setEuroKm] = useState("");
  const [kmMax, setKmMax] = useState("");
  const [jourFerme, setJourFerme] = useState("");
  const [heureFerme, setHeureFerme] = useState("");
  const restaurants = spots.filter((spot) => profil.restaurants == null || profil.restaurants.includes(spot.id));

  useEffect(() => {
    void fetch("/api/admin/reglages", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: Reglages) => setReglages({ ...vide, ...corps, livraison: corps.livraison ?? vide.livraison, distance: { ...vide.distance, ...(corps.distance ?? {}) }, creneaux: { ...vide.creneaux, ...(corps.creneaux ?? {}) } }))
      .catch(() => setMessage("Les réglages n'ont pas pu être lus."));
  }, []);

  if (profil.role === "staff") {
    return <h1 className="font-display text-4xl font-extrabold">Rubrique fermée</h1>;
  }

  async function enregistrer(suivant: Reglages) {
    // Tous les réglages partent ensemble afin que le serveur conserve un ensemble cohérent.
    setMessage("");
    const reponse = await fetch("/api/admin/reglages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(suivant) });
    const corps = (await reponse.json()) as Reglages;
    if (!reponse.ok) {
      setMessage(corps.message ?? "Les réglages n'ont pas été enregistrés.");
      return false;
    }
    setReglages(corps);
    setMessage("Enregistré. Le site public suit ce réglage.");
    return true;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Livraison et click & collect</h1>
        <p className="mt-2 max-w-2xl text-charbon/75">Tant que le mode reste « aucun frais », le total des livraisons ne change pas. Les frais que tu ajoutes sont recalculés par le serveur.</p>
      </div>
      {message ? <p className="text-sm font-semibold">{message}</p> : null}
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">Distance et prix</h2>
        <p className="mt-2 text-sm text-charbon/70">Chaque ligne est un trajet : une distance, et son prix. Tu peux en ajouter autant que tu veux.</p>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const jusquaKm = Number(km.replace(",", ".").replace(/[^\d.]/g, ""));
          const montant = Number(fraisKm.replace(",", ".").replace(/[^\d.]/g, ""));
          if (!Number.isFinite(jusquaKm) || jusquaKm <= 0 || jusquaKm > 200 || !Number.isFinite(montant) || montant < 0 || montant > 80) {
            setMessage("Indique la distance, jusqu'à 200 km, et le prix de ce trajet, jusqu'à 80 €.");
            return;
          }
          const palier = { jusquaKm: Math.round(jusquaKm * 10) / 10, frais: Math.round(montant * 100) / 100 };
          void enregistrer({
            ...reglages,
            livraison: { ...reglages.livraison, mode: "distance" },
            distance: { ...reglages.distance, paliers: [...reglages.distance.paliers, palier] },
          }).then((ok) => {
            if (!ok) return;
            setKm("");
            setFraisKm("");
          });
        }}>
          <label className="text-sm font-semibold">
            Distance du trajet
            <input value={km} onChange={(event) => setKm(event.target.value)} inputMode="decimal" placeholder="15 km" aria-label="Distance du trajet en kilomètres" className="mt-1 block rounded-xl border border-charbon/15 px-3 py-2" />
          </label>
          <label className="text-sm font-semibold">
            Prix du trajet
            <input value={fraisKm} onChange={(event) => setFraisKm(event.target.value)} inputMode="decimal" placeholder="6 €" aria-label="Prix de ce trajet" className="mt-1 block rounded-xl border border-charbon/15 px-3 py-2" />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white">Ajouter un autre trajet</button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {reglages.distance.paliers.map((palier) => (
            <li key={`${palier.jusquaKm}-${palier.frais}`} className="flex flex-wrap items-center justify-between gap-2">
              <span>Jusqu'à {palier.jusquaKm.toLocaleString("fr-FR")} km · {palier.frais.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
              <button type="button" onClick={() => {
                const paliers = reglages.distance.paliers.filter((item) => item.jusquaKm !== palier.jusquaKm || item.frais !== palier.frais);
                void enregistrer({
                  ...reglages,
                  livraison: { ...reglages.livraison, mode: paliers.length === 0 && reglages.distance.euroParKm <= 0 ? "aucun" : reglages.livraison.mode },
                  distance: { ...reglages.distance, paliers },
                });
              }} className="font-semibold underline">Retirer</button>
            </li>
          ))}
        </ul>
        <form className="mt-6 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const euro = Number(euroKm.replace(",", ".").replace(/[^\d.]/g, ""));
          const max = Number(kmMax.replace(",", ".").replace(/[^\d.]/g, ""));
          if (!Number.isFinite(euro) || euro <= 0 || euro > 80) {
            setMessage("Le prix d'un kilomètre va de 0,01 € à 80 €.");
            return;
          }
          if (!Number.isFinite(max) || max < 1 || max > 200) {
            setMessage("La distance va de 1 à 200 km.");
            return;
          }
          void enregistrer({
            ...reglages,
            livraison: { ...reglages.livraison, mode: "distance" },
            distance: { ...reglages.distance, euroParKm: Math.round(euro * 100) / 100, kmMax: Math.round(max * 10) / 10 },
          });
        }}>
          <label className="text-sm font-semibold">
            Prix d'un km
            <input value={euroKm} onChange={(event) => setEuroKm(event.target.value)} inputMode="decimal" placeholder="1 €" className="mt-1 block rounded-xl border border-charbon/15 px-3 py-2" />
          </label>
          <label className="text-sm font-semibold">
            Jusqu'à
            <input value={kmMax} onChange={(event) => setKmMax(event.target.value)} inputMode="decimal" placeholder="km" className="mt-1 block w-28 rounded-xl border border-charbon/15 px-3 py-2" />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white">Activer</button>
        </form>
        {reglages.distance.euroParKm > 0 && reglages.livraison.mode === "distance" ? (
          <p className="mt-3 text-sm">
            Actif : {reglages.distance.euroParKm.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })} par km, jusqu'à {reglages.distance.kmMax.toLocaleString("fr-FR")} km.
            {" "}
            <button type="button" className="font-semibold underline" onClick={() => void enregistrer({ ...reglages, livraison: { ...reglages.livraison, mode: reglages.distance.paliers.length === 0 ? "aucun" : "distance" }, distance: { ...reglages.distance, euroParKm: 0 } })}>Arrêter</button>
          </p>
        ) : null}
        <h2 className="mt-8 font-display text-2xl font-bold">Frais de course</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(["aucun", "zones", "distance"] as const).map((mode) => (
            <button key={mode} type="button" onClick={() => void enregistrer({ ...reglages, livraison: { ...reglages.livraison, mode } })} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${reglages.livraison.mode === mode ? "bg-charbon text-ivoire" : "bg-ivoire"}`}>
              {mode === "aucun" ? "Aucun frais" : mode === "zones" ? "Par code postal" : "Par distance"}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-charbon/70">{reglages.livraison.mode === "distance" ? "La distance utilise OpenRouteService. Sans clé de carte sur le serveur, aucune livraison dans ce mode n'est acceptée." : reglages.livraison.mode === "zones" ? "Chaque livraison dans un code postal enregistré ajoute les frais au total." : "Ajoute une zone pour appliquer des frais. Sans zone, la course reste à zéro."}</p>
        <form className="mt-4 grid gap-3 md:grid-cols-4" onSubmit={(event) => {
          event.preventDefault();
          const liste = [...new Set(codes.split(/[,\s]+/).filter((code) => /^\d{5}$/.test(code)))];
          const montant = Number(frais.replace(",", "."));
          if (nom.trim().length < 2 || liste.length === 0 || !Number.isFinite(montant) || montant < 0 || montant > 80) {
            setMessage("Indique un nom, des codes postaux à 5 chiffres, et des frais entre 0 et 80 €.");
            return;
          }
          void enregistrer({
            ...reglages,
            livraison: {
              mode: "zones",
              zones: [...reglages.livraison.zones, { id: crypto.randomUUID(), restaurantId, nom: nom.trim(), codesPostaux: liste, frais: Math.round(montant * 100) / 100, actif: true }],
            },
          }).then((ok) => {
            if (!ok) return;
            setNom("");
            setCodes("");
            setFrais("");
          });
        }}>
          <input value={nom} onChange={(event) => setNom(event.target.value)} placeholder="Nom de la zone" className="rounded-xl border border-charbon/15 px-3 py-2" />
          <select value={restaurantId} onChange={(event) => setRestaurantId(event.target.value)} className="rounded-xl border border-charbon/15 bg-white px-3 py-2">
            {restaurants.map((spot) => <option key={spot.id} value={spot.id}>{spot.city}</option>)}
          </select>
          <input value={codes} onChange={(event) => setCodes(event.target.value)} placeholder="93600, 93700" className="rounded-xl border border-charbon/15 px-3 py-2" />
          <input value={frais} onChange={(event) => setFrais(event.target.value)} placeholder="Frais €" className="rounded-xl border border-charbon/15 px-3 py-2" />
          <button type="submit" className="min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white">Ajouter la zone</button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {reglages.livraison.zones.map((zone) => (
            <li key={zone.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>{zone.nom} · {zone.codesPostaux.join(", ")} · {zone.frais.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}</span>
              <button type="button" onClick={() => {
                const zones = reglages.livraison.zones.filter((item) => item.id !== zone.id);
                void enregistrer({ ...reglages, livraison: { mode: zones.length === 0 ? "aucun" : reglages.livraison.mode, zones } });
              }} className="font-semibold underline">Retirer</button>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">Créneaux</h2>
        <p className="mt-2 text-sm text-charbon/70">Ajoute un jour et une heure. Le bouton reste là : tu peux en ajouter autant que tu veux.</p>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const heure = heureFerme.slice(0, 5);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(jourFerme) || !/^\d{2}:\d{2}$/.test(heure)) {
            setMessage("Choisis le jour et l'heure du créneau.");
            return;
          }
          const clef = `${restaurantId}|${jourFerme} ${heure}`;
          if (reglages.creneaux.ajoutes.includes(clef)) {
            setMessage("Ce créneau est déjà ajouté.");
            return;
          }
          void enregistrer({
            ...reglages,
            creneaux: { ...reglages.creneaux, actif: true, ajoutes: [...reglages.creneaux.ajoutes, clef] },
          }).then((ok) => {
            if (!ok) return;
            setJourFerme("");
            setHeureFerme("");
          });
        }}>
          <label className="text-sm font-semibold">
            Jour
            <input type="date" value={jourFerme} onChange={(event) => setJourFerme(event.target.value)} className="mt-1 block rounded-xl border border-charbon/15 px-3 py-2" />
          </label>
          <label className="text-sm font-semibold">
            Heure
            <input type="time" value={heureFerme} onChange={(event) => setHeureFerme(event.target.value)} className="mt-1 block rounded-xl border border-charbon/15 px-3 py-2" />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white">Ajouter un créneau</button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {reglages.creneaux.ajoutes.map((clef) => (
            <li key={clef} className="flex flex-wrap items-center justify-between gap-2">
              <span>{restaurants.find((spot) => spot.id === clef.split("|")[0])?.city ?? "Restaurant"} · {clef.split("|")[1]}</span>
              <button type="button" onClick={() => void enregistrer({ ...reglages, creneaux: { ...reglages.creneaux, ajoutes: reglages.creneaux.ajoutes.filter((item) => item !== clef) } })} className="font-semibold underline">Retirer</button>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-charbon/70">La réservation ouverte propose aussi les heures d'ouverture. Un créneau complet est refusé.</p>
        <button type="button" onClick={() => void enregistrer({ ...reglages, creneaux: { ...reglages.creneaux, actif: !reglages.creneaux.actif } })} className="mt-3 min-h-11 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">
          {reglages.creneaux.actif ? "Désactiver la réservation" : "Activer la réservation"}
        </button>
        <label className="mt-4 block text-sm font-semibold">
          Commandes maximum par créneau
          <input type="number" min={1} max={50} value={reglages.creneaux.capacite} onChange={(event) => setReglages({ ...reglages, creneaux: { ...reglages.creneaux, capacite: Number(event.target.value) } })} className="mt-1 block w-28 rounded-xl border border-charbon/15 px-3 py-2" />
        </label>
        <button type="button" onClick={() => void enregistrer(reglages)} className="mt-3 min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white">Enregistrer la capacité</button>
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault();
          const heure = heureFerme.slice(0, 5);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(jourFerme) || !/^\d{2}:\d{2}$/.test(heure)) {
            setMessage("Choisis le jour et l'heure du créneau à fermer.");
            return;
          }
          const clef = `${restaurantId}|${jourFerme} ${heure}`;
          if (reglages.creneaux.fermes.includes(clef)) {
            setMessage("Ce créneau est déjà fermé.");
            return;
          }
          void enregistrer({ ...reglages, creneaux: { ...reglages.creneaux, fermes: [...reglages.creneaux.fermes, clef] } }).then((ok) => {
            if (!ok) return;
            setJourFerme("");
            setHeureFerme("");
          });
        }}>
          <input type="date" value={jourFerme} onChange={(event) => setJourFerme(event.target.value)} className="rounded-xl border border-charbon/15 px-3 py-2" />
          <input type="time" value={heureFerme} onChange={(event) => setHeureFerme(event.target.value)} className="rounded-xl border border-charbon/15 px-3 py-2" />
          <button type="submit" className="min-h-11 rounded-full bg-white px-4 text-sm font-semibold">Fermer ce créneau</button>
        </form>
        {reglages.creneaux.fermes.length > 0 ? (
          <ul className="mt-4 space-y-2 text-sm">
            {reglages.creneaux.fermes.map((clef) => (
              <li key={clef} className="flex flex-wrap items-center justify-between gap-2">
                <span>{restaurants.find((spot) => spot.id === clef.split("|")[0])?.city ?? "Restaurant"} · {clef.split("|")[1]}</span>
                <button type="button" onClick={() => void enregistrer({ ...reglages, creneaux: { ...reglages.creneaux, fermes: reglages.creneaux.fermes.filter((item) => item !== clef) } })} className="font-semibold underline">Rouvrir</button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">Uber Direct</h2>
        <p className="mt-2 max-w-2xl">{reglages.uber ? "Le compte Uber Direct est configuré. Une livraison se demande depuis la commande." : "Les courses partent avec les livreurs du restaurant. Uber Direct s'ouvre quand le compte Uber est posé sur le serveur."}</p>
      </section>
      <section className="rounded-3xl border border-charbon/10 bg-white p-5">
        <h2 className="font-display text-2xl font-bold">SMS</h2>
        <p className="mt-2 max-w-2xl">Aucun envoi automatique n'est branché. Depuis une commande, « Écrire un SMS » ouvre le message sur le téléphone du restaurant. Le site ne marque pas ce message comme envoyé.</p>
      </section>
    </div>
  );
}
