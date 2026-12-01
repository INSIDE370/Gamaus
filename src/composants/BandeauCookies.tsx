/** Recueille et mémorise le choix de consentement pour la mesure d’audience. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const CLE = "gamaus_cookie_consent";

export type ConsentementCookies = {
  necessaire: true;
  mesure: boolean;
  date: string;
};

export function lireConsentement(): ConsentementCookies | null {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return null;
    const lu = JSON.parse(brut) as ConsentementCookies;
    if (lu && typeof lu.mesure === "boolean") return { necessaire: true, mesure: lu.mesure, date: lu.date };
  } catch {
    /* Consentement absent ou illisible : le bandeau sera proposé à nouveau. */
  }
  return null;
}

export function BandeauCookies() {
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    setOuvert(!lireConsentement());
  }, []);

  function enregistrer(mesure: boolean) {
    const valeur: ConsentementCookies = { necessaire: true, mesure, date: new Date().toISOString() };
    localStorage.setItem(CLE, JSON.stringify(valeur));
    window.dispatchEvent(new CustomEvent("gamaus:consent", { detail: valeur }));
    setOuvert(false);
  }

  if (!ouvert) return null;

  return (
    <div
      role="dialog"
      aria-label="Consentement cookies"
      className="no-print fixed inset-x-3 bottom-3 z-[80] border-4 border-ink bg-paper p-4 text-ink shadow-[8px_8px_0_#140d08] sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-md"
    >
      <p className="font-sans text-base font-extrabold">Cookies</p>
      <p className="mt-2 text-sm leading-relaxed text-ink/80">
        On utilise le stockage local pour le panier et, si tu acceptes, une mesure d’audience anonyme. Pas de pub.{" "}
        <Link to="/cookies" className="font-bold text-leaf underline">
          En savoir plus
        </Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn sm" onClick={() => enregistrer(true)}>
          Tout accepter
        </button>
        <button type="button" className="btn ghost sm" onClick={() => enregistrer(false)}>
          Essentiels seulement
        </button>
      </div>
    </div>
  );
}
