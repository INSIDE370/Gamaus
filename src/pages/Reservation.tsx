// Demande de réservation : prépare les informations avant l’appel de confirmation au restaurant.
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ChampHoneypot, estSpamHoneypot } from "../composants/ChampHoneypot";
import { getSpot } from "../donnees/lieux";
import { usePageMeta } from "../outils/referencement";

export function ReservePage() {
  const spot = getSpot("drancy");
  const [sent, setSent] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [people, setPeople] = useState("2");
  const [honeypot, setHoneypot] = useState("");

  usePageMeta(
    "Réserver à Drancy | GAMAUS",
    "Demande de table au GAMAUS de Drancy, 40 avenue Henri Barbusse. La confirmation se fait par téléphone.",
    "/restaurants/drancy/reserver",
  );

  if (!spot) return null;

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (estSpamHoneypot(honeypot)) return;
    setSent(true);
  }

  return (
    <article className="mx-auto max-w-xl px-4 py-12 md:px-8 md:py-16">
      <p className="text-xs font-bold tracking-[0.18em] text-terre uppercase">Drancy</p>
      <h1 className="mt-3 font-display text-5xl font-bold tracking-[0.08em]">Réservez votre place</h1>
      <p className="mt-4 text-base leading-relaxed text-charbon/75">
        Date, heure, nombre de personnes. Le site ne confirme pas la table : tu appelles le restaurant, il te dit si c'est bon.
      </p>
      <form className="relative mt-8 space-y-4" onSubmit={onSubmit}>
        <ChampHoneypot value={honeypot} onChange={setHoneypot} />
        <label className="block text-sm font-semibold">
          Date
          <input required type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full rounded-2xl border border-charbon/15 bg-white px-4 py-3" />
        </label>
        <label className="block text-sm font-semibold">
          Heure
          <input required type="time" value={time} onChange={(event) => setTime(event.target.value)} className="mt-2 w-full rounded-2xl border border-charbon/15 bg-white px-4 py-3" />
        </label>
        <label className="block text-sm font-semibold">
          Nombre de personnes
          <input required min={1} max={20} type="number" value={people} onChange={(event) => setPeople(event.target.value)} className="mt-2 w-full rounded-2xl border border-charbon/15 bg-white px-4 py-3" />
        </label>
        <button type="submit" className="inline-flex min-h-11 items-center rounded-full bg-vert px-5 text-sm font-semibold text-white">
          Préparer la demande
        </button>
      </form>
      {sent ? (
        <div className="mt-6 rounded-[1.3rem] bg-white p-5 shadow-carte">
          <p className="font-semibold">Demande prête, pas encore confirmée.</p>
          <p className="mt-2 text-sm leading-relaxed text-charbon/75">
            {people} personne{Number(people) > 1 ? "s" : ""}, le {date} à {time}. Appelle le {spot.phoneDisplay}.
          </p>
          <a href={`tel:${spot.phoneTel}`} className="mt-4 inline-block text-sm font-bold text-terre">
            Appeler Drancy
          </a>
        </div>
      ) : null}
      <Link to="/restaurants/drancy" className="mt-8 inline-block text-sm font-bold text-terre">
        Retour au restaurant
      </Link>
    </article>
  );
}
