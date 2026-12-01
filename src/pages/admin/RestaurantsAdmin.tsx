// Gestion des restaurants : coordonnées et horaires répercutés sur le site public.
import { useEffect, useState, type FormEvent } from "react";
import { spots, type Spot } from "../../donnees/lieux";
import { ficheDepuis, type HoraireSaisi } from "../../donnees/lieuxPublique";
import { useSessionAdmin } from "./session";

const jours = [
  { day: 1, label: "Lundi" },
  { day: 2, label: "Mardi" },
  { day: 3, label: "Mercredi" },
  { day: 4, label: "Jeudi" },
  { day: 5, label: "Vendredi" },
  { day: 6, label: "Samedi" },
  { day: 0, label: "Dimanche" },
];

function ligne(horaire: HoraireSaisi | undefined) {
  if (!horaire || horaire.ferme) return "Fermé";
  return `${horaire.ouvre} – ${horaire.fermeHeure}`;
}

export function RestaurantsAdmin() {
  const profil = useSessionAdmin();
  const [lieux, setLieux] = useState<Spot[]>(spots);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [rue, setRue] = useState("");
  const [codePostal, setCodePostal] = useState("");
  const [telephone, setTelephone] = useState("");
  const [horaires, setHoraires] = useState<HoraireSaisi[]>([]);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const visibles = lieux.filter((spot) => profil.restaurants == null || profil.restaurants.includes(spot.id));

  useEffect(() => {
    void fetch("/api/admin/lieux", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: { lieux?: Spot[] }) => {
        if (Array.isArray(corps.lieux) && corps.lieux.length > 0) setLieux(corps.lieux);
      })
      .catch(() => setMessage("Les restaurants n'ont pas pu être lus."));
  }, []);

  function modifier(spot: Spot) {
    const fiche = ficheDepuis(spot);
    setOuvert(spot.id);
    setRue(fiche.rue);
    setCodePostal(fiche.codePostal);
    setTelephone(fiche.telephone);
    setHoraires(fiche.horaires);
    setMessage("");
  }

  function changerHoraire(day: number, patch: Partial<HoraireSaisi>) {
    setHoraires((liste) => liste.map((horaire) => (horaire.day === day ? { ...horaire, ...patch } : horaire)));
  }

  async function enregistrer(event: FormEvent) {
    event.preventDefault();
    if (!ouvert) return;
    // Le serveur renvoie la fiche normalisée qui remplace celle affichée localement.
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/lieux", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: ouvert, rue, codePostal, telephone, horaires }),
      });
      const corps = (await reponse.json()) as { lieu?: Spot; message?: string };
      if (!reponse.ok || !corps.lieu) {
        setMessage(corps.message ?? "Le restaurant n'a pas été enregistré.");
        return;
      }
      setLieux((liste) => liste.map((lieu) => (lieu.id === corps.lieu?.id ? corps.lieu : lieu)));
      setMessage("Enregistré. Le site public affiche ces informations.");
      window.dispatchEvent(new Event("gamaus-carte"));
    } catch {
      setMessage("Le restaurant n'a pas été enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  const choisi = visibles.find((spot) => spot.id === ouvert);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Restaurants</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Modifie l'adresse, le téléphone et les horaires. Le site public suit la fiche enregistrée.</p>
      </div>
      {choisi ? (
        <form onSubmit={(event) => void enregistrer(event)} className="space-y-4 rounded-3xl bg-white px-5 py-5">
          <p className="font-display text-2xl">{choisi.city}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold sm:col-span-2">
              Rue
              <input value={rue} onChange={(event) => setRue(event.target.value)} className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
            </label>
            <label className="block text-sm font-semibold">
              Code postal
              <input value={codePostal} onChange={(event) => setCodePostal(event.target.value)} inputMode="numeric" className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
            </label>
            <label className="block text-sm font-semibold">
              Téléphone
              <input value={telephone} onChange={(event) => setTelephone(event.target.value)} inputMode="tel" className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
            </label>
          </div>
          <ul className="space-y-2">
            {jours.map((jour) => {
              const horaire = horaires.find((item) => item.day === jour.day);
              const ferme = horaire?.ferme !== false;
              return (
                <li key={jour.day} className="grid items-center gap-2 rounded-2xl bg-ivoire px-3 py-3 sm:grid-cols-[7rem_auto_1fr_1fr]">
                  <span className="text-sm font-semibold">{jour.label}</span>
                  <button
                    type="button"
                    onClick={() => changerHoraire(jour.day, { ferme: !ferme })}
                    className={`min-h-10 rounded-full px-3 text-sm font-semibold ${ferme ? "bg-charbon text-ivoire" : "bg-white"}`}
                  >
                    {ferme ? "Fermé" : "Ouvert"}
                  </button>
                  <input
                    type="time"
                    aria-label={`${jour.label}, ouverture`}
                    value={horaire?.ouvre ?? ""}
                    disabled={ferme}
                    onChange={(event) => changerHoraire(jour.day, { ouvre: event.target.value, ferme: false })}
                    className="rounded-xl border border-charbon/15 bg-white px-3 py-2 disabled:opacity-40"
                  />
                  <input
                    type="time"
                    aria-label={`${jour.label}, fermeture`}
                    value={horaire?.fermeHeure ?? ""}
                    disabled={ferme}
                    onChange={(event) => changerHoraire(jour.day, { fermeHeure: event.target.value, ferme: false })}
                    className="rounded-xl border border-charbon/15 bg-white px-3 py-2 disabled:opacity-40"
                  />
                </li>
              );
            })}
          </ul>
          {message ? <p className="text-sm font-semibold">{message}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={envoi} className="min-h-11 rounded-full bg-vert px-5 text-sm font-semibold text-white disabled:opacity-60">
              {envoi ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button type="button" onClick={() => setOuvert(null)} className="min-h-11 rounded-full bg-ivoire px-5 text-sm font-semibold">
              Retour
            </button>
          </div>
        </form>
      ) : message ? <p className="text-sm font-semibold">{message}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {visibles.map((spot) => {
          const fiche = ficheDepuis(spot);
          return (
            <article key={spot.id} className={`rounded-3xl border border-charbon/10 bg-white p-5 ${ouvert === spot.id ? "ring-2 ring-safran" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold">{spot.city}</h2>
                <button type="button" onClick={() => modifier(spot)} className="min-h-10 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">
                  Modifier
                </button>
              </div>
              <p className="mt-2 text-sm">{spot.street}, {spot.postalCode} {spot.city}</p>
              <p className="text-sm">
                <a href={`tel:${spot.phoneTel}`} className="font-semibold underline">{spot.phoneDisplay}</a>
              </p>
              <ul className="mt-4 space-y-1 text-sm">
                {jours.map((jour) => (
                  <li key={jour.day} className="flex justify-between gap-4">
                    <span>{jour.label}</span>
                    <span>{ligne(fiche.horaires.find((item) => item.day === jour.day))}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
