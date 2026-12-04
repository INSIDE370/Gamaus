/** Sélecteur de créneau immédiat ou planifié selon les disponibilités du restaurant. */
import { useEffect, useMemo, useState } from "react";

type Creneau = { heure: string; restant: number; ouvert: boolean };
type ModeMoment = "asap" | "plus-tard";

const joursSemaine = ["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"];

function jourParis(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function heureParis(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

function ajouterJours(jour: string, jours: number) {
  const [annee, mois, jourMois] = jour.split("-").map(Number);
  return new Date(Date.UTC(annee, mois - 1, jourMois + jours)).toISOString().slice(0, 10);
}

function moisAnnee(jour: string) {
  const date = new Date(`${jour}T12:00:00+01:00`);
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", month: "long", year: "numeric" }).format(date);
}

function libelleJour(jour: string) {
  const date = new Date(`${jour}T12:00:00+01:00`);
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(date);
}

function minutesVersHeure(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function plage(heure: string, pas: number) {
  const [h, m] = heure.split(":").map(Number);
  const debut = h * 60 + m;
  const fin = debut + pas;
  return `${heure.replace(":", "h")} – ${minutesVersHeure(fin).replace(":", "h")}`;
}

function cellulesMois(annee: number, mois: number) {
  const premier = new Date(Date.UTC(annee, mois - 1, 1));
  const debutSemaine = (premier.getUTCDay() + 6) % 7;
  const joursDansMois = new Date(Date.UTC(annee, mois, 0)).getUTCDate();
  const cellules: (string | null)[] = [];
  for (let i = 0; i < debutSemaine; i += 1) cellules.push(null);
  for (let jour = 1; jour <= joursDansMois; jour += 1) {
    cellules.push(`${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`);
  }
  while (cellules.length % 7 !== 0) cellules.push(null);
  return cellules;
}

export function ChoixCreneau({
  restaurantId,
  date,
  heure,
  onDate,
  onHeure,
  obligatoire,
}: {
  restaurantId: string;
  date: string;
  heure: string;
  onDate: (valeur: string) => void;
  onHeure: (valeur: string) => void;
  obligatoire: boolean;
}) {
  const aujourdhui = jourParis();
  const [mode, setMode] = useState<ModeMoment>(heure && date !== aujourdhui ? "plus-tard" : "asap");
  const [pas, setPas] = useState(15);
  const [creneaux, setCreneaux] = useState<Creneau[]>([]);
  const [vueMois, setVueMois] = useState(() => (date || aujourdhui).slice(0, 7));
  const [grilleOuverte, setGrilleOuverte] = useState(false);

  const maxJour = ajouterJours(aujourdhui, 14);
  const [anneeVue, moisVue] = vueMois.split("-").map(Number);
  const cellules = useMemo(() => cellulesMois(anneeVue, moisVue), [anneeVue, moisVue]);

  useEffect(() => {
    const controleur = new AbortController();
    void fetch("/api/service", { signal: controleur.signal })
      .then((reponse) => reponse.json())
      .then((corps: { pasMinutes?: number }) => {
        const valeur = Number(corps.pasMinutes);
        if ([5, 10, 15, 20, 30].includes(valeur)) setPas(valeur);
      })
      .catch(() => undefined);
    return () => controleur.abort();
  }, []);

  useEffect(() => {
    if (!date || !restaurantId) {
      setCreneaux([]);
      return;
    }
    const controleur = new AbortController();
    void fetch(`/api/service/creneaux?restaurant=${encodeURIComponent(restaurantId)}&date=${encodeURIComponent(date)}`, { signal: controleur.signal })
      .then((reponse) => reponse.json())
      .then((corps: { creneaux?: Creneau[] }) => {
        const liste = corps.creneaux ?? [];
        if (date !== aujourdhui) {
          setCreneaux(liste);
          return;
        }
        // Pour aujourd’hui, les créneaux déjà passés restent visibles mais indisponibles.
        const maintenant = heureParis();
        setCreneaux(liste.map((creneau) => (creneau.heure <= maintenant ? { ...creneau, ouvert: false } : creneau)));
      })
      .catch(() => undefined);
    return () => controleur.abort();
  }, [date, restaurantId, aujourdhui]);

  const premierOuvert = creneaux.find((creneau) => creneau.ouvert)?.heure ?? "";
  const asapLabel = premierOuvert ? plage(premierOuvert, pas) : "Bientôt";

  useEffect(() => {
    if (mode !== "asap") return;
    if (!date || date !== aujourdhui) onDate(aujourdhui);
  }, [mode, date, aujourdhui, onDate]);

  useEffect(() => {
    if (mode !== "asap") return;
    if (premierOuvert && heure !== premierOuvert) onHeure(premierOuvert);
  }, [mode, premierOuvert, heure, onHeure]);

  function choisirAsap() {
    setMode("asap");
    setGrilleOuverte(false);
    onDate(aujourdhui);
    if (premierOuvert) onHeure(premierOuvert);
  }

  function choisirPlusTard() {
    setMode("plus-tard");
    setGrilleOuverte(false);
    if (!date || date < aujourdhui) onDate(aujourdhui);
    onHeure("");
  }

  function choisirJour(jour: string) {
    if (jour < aujourdhui || jour > maxJour) return;
    onDate(jour);
    onHeure("");
    setGrilleOuverte(true);
  }

  function validerHeure(valeur: string) {
    onHeure(valeur);
    setGrilleOuverte(false);
  }

  const moisPrecedent = moisVue === 1 ? `${anneeVue - 1}-12` : `${anneeVue}-${String(moisVue - 1).padStart(2, "0")}`;
  const moisSuivant = moisVue === 12 ? `${anneeVue + 1}-01` : `${anneeVue}-${String(moisVue + 1).padStart(2, "0")}`;

  return (
    <div className="space-y-3">
      <p className="font-display text-2xl font-bold tracking-[0.08em]">Pour quand ?</p>

      <div className="space-y-2" role="radiogroup" aria-label="Moment de la commande">
        <button
          type="button"
          role="radio"
          aria-checked={mode === "asap"}
          onClick={choisirAsap}
          disabled={!premierOuvert && date === aujourdhui}
          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition disabled:opacity-50 ${mode === "asap" ? "border-charbon bg-sable" : "border-charbon/20 bg-white"}`}
        >
          <span>
            <span className="block text-sm font-bold">Dès que possible</span>
            <span className="block text-xs text-charbon/65">{asapLabel}</span>
          </span>
          <span className={`grid h-5 w-5 place-items-center rounded-full border ${mode === "asap" ? "border-charbon bg-charbon" : "border-charbon/35"}`} aria-hidden="true">
            {mode === "asap" ? <span className="h-2 w-2 rounded-full bg-ivoire" /> : null}
          </span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={mode === "plus-tard"}
          onClick={choisirPlusTard}
          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${mode === "plus-tard" ? "border-charbon bg-sable" : "border-charbon/20 bg-white"}`}
        >
          <span className="text-sm font-bold">Pour plus tard</span>
          <span className={`grid h-5 w-5 place-items-center rounded-full border ${mode === "plus-tard" ? "border-charbon bg-charbon" : "border-charbon/35"}`} aria-hidden="true">
            {mode === "plus-tard" ? <span className="h-2 w-2 rounded-full bg-ivoire" /> : null}
          </span>
        </button>
      </div>

      {mode === "plus-tard" && !grilleOuverte ? (
        <div className="max-w-xs rounded-lg border border-charbon/15 bg-ivoire/70 p-2">
          <div className="mb-1.5 flex items-center justify-between gap-1">
            <button type="button" aria-label="Mois précédent" onClick={() => setVueMois(moisPrecedent)} className="grid h-7 w-7 place-items-center rounded-full text-sm text-charbon/60 hover:bg-white">
              ‹
            </button>
            <p className="font-display text-sm font-bold capitalize">{moisAnnee(`${vueMois}-01`)}</p>
            <button type="button" aria-label="Mois suivant" onClick={() => setVueMois(moisSuivant)} className="grid h-7 w-7 place-items-center rounded-full text-sm text-charbon/60 hover:bg-white">
              ›
            </button>
          </div>
          <div className="mb-0.5 grid grid-cols-7 gap-0.5 text-center text-[9px] font-semibold tracking-wide text-charbon/45">
            {joursSemaine.map((jour) => (
              <span key={jour}>{jour}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {cellules.map((jour, index) => {
              if (!jour) return <span key={`vide-${index}`} className="h-7" />;
              const disponible = jour >= aujourdhui && jour <= maxJour;
              const choisi = jour === date;
              return (
                <button
                  key={jour}
                  type="button"
                  disabled={!disponible}
                  onClick={() => choisirJour(jour)}
                  className={`h-7 rounded-md text-xs font-semibold transition disabled:cursor-default disabled:text-charbon/25 ${
                    choisi ? "bg-terre text-white" : disponible ? "border border-charbon/15 bg-white hover:border-charbon/40" : ""
                  }`}
                >
                  {Number(jour.slice(8))}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {mode === "plus-tard" && grilleOuverte && date ? (
        <div className="space-y-3 rounded-xl border border-charbon/15 bg-ivoire/70 p-3">
          <p className="text-sm font-bold capitalize">{libelleJour(date)}</p>
          {creneaux.length === 0 ? (
            <p className="text-sm text-charbon/70">Aucun créneau ce jour-là.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Créneaux disponibles">
              {creneaux.map((creneau) => (
                <button
                  key={creneau.heure}
                  type="button"
                  disabled={!creneau.ouvert}
                  onClick={() => validerHeure(creneau.heure)}
                  className={`min-h-10 rounded-lg border px-1 text-center text-xs font-semibold disabled:opacity-35 sm:text-sm ${
                    heure === creneau.heure ? "border-charbon bg-sable" : "border-charbon/15 bg-white"
                  }`}
                >
                  {plage(creneau.heure, pas)}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              disabled={!heure}
              onClick={() => setGrilleOuverte(false)}
              className="min-h-10 rounded-lg bg-terre px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Valider
            </button>
            <button type="button" onClick={() => setGrilleOuverte(false)} className="text-sm font-semibold underline">
              Fermer
            </button>
          </div>
        </div>
      ) : null}

      {mode === "plus-tard" && date && heure && !grilleOuverte ? (
        <button type="button" onClick={() => setGrilleOuverte(true)} className="w-full rounded-xl border border-charbon/15 bg-white px-4 py-3 text-left text-sm">
          <span className="font-semibold capitalize">{libelleJour(date)}</span>
          <span className="mt-0.5 block text-charbon/70">{plage(heure, pas)}</span>
        </button>
      ) : null}

      {obligatoire && !heure ? <p className="text-sm font-semibold text-terracotta">Choisis un créneau pour continuer.</p> : null}
    </div>
  );
}
