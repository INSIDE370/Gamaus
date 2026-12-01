/** Cloche de suivi qui relaie les changements d’état envoyés par la cuisine. */
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  compterAlertesNonLues,
  lireAlertesSuivi,
  marquerAlertesLues,
  rafraichirSuivis,
  suivreAlertesSuivi,
  type AlerteSuivi,
} from "../outils/notificationsSuivi";
import { libelleSuivi } from "./SuiviCommande";

function heureCourte(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ClocheSuivi({ tonClair: _tonClair = false }: { tonClair?: boolean }) {
  const [ouvert, setOuvert] = useState(false);
  const [alertes, setAlertes] = useState<AlerteSuivi[]>([]);
  const [nonLues, setNonLues] = useState(0);
  const boite = useRef<HTMLDivElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  const titreId = useId();

  useEffect(() => {
    const sync = () => {
      setAlertes(lireAlertesSuivi());
      setNonLues(compterAlertesNonLues());
    };
    sync();
    return suivreAlertesSuivi(sync);
  }, []);

  useEffect(() => {
    let ignore = false;
    // Le suivi est rafraîchi régulièrement, sauf lorsque l’onglet est masqué.
    const tour = async () => {
      if (document.visibilityState === "hidden") return;
      await rafraichirSuivis();
      if (!ignore) {
        setAlertes(lireAlertesSuivi());
        setNonLues(compterAlertesNonLues());
      }
    };
    void tour();
    const timer = window.setInterval(() => void tour(), 10000);
    const visibilite = () => {
      if (document.visibilityState === "visible") void tour();
    };
    document.addEventListener("visibilitychange", visibilite);
    return () => {
      ignore = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibilite);
    };
  }, []);

  useEffect(() => {
    if (!ouvert) return;
    marquerAlertesLues();
    setNonLues(0);
    setAlertes(lireAlertesSuivi());
    const dehors = (event: Event) => {
      const cible = event.target as Node;
      if (boite.current?.contains(cible) || panneau.current?.contains(cible)) return;
      setOuvert(false);
    };
    const clavier = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOuvert(false);
    };
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("keydown", clavier);
    return () => {
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", clavier);
    };
  }, [ouvert]);

  return (
    <div ref={boite} className="relative">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={titreId}
        aria-label={nonLues > 0 ? `Notifications de suivi, ${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Notifications de suivi"}
        className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-ink bg-paper text-ink"
        onClick={() => setOuvert((valeur) => !valeur)}
      >
        <svg viewBox="0 0 24 24" className={`h-6 w-6 ${nonLues > 0 ? "origin-top animate-[cloche-suivi_0.7s_ease-in-out_2]" : ""}`} aria-hidden="true">
          <path
            d="M12 3.5a5 5 0 0 0-5 5v2.2c0 .7-.2 1.4-.6 2L5.2 14.5c-.5.7 0 1.7.9 1.7h11.8c.9 0 1.4-1 .9-1.7L17.6 12.7c-.4-.6-.6-1.3-.6-2V8.5a5 5 0 0 0-5-5Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M10 17.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
        {nonLues > 0 ? (
          <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ink bg-fire px-1 text-[11px] font-bold text-paper">
            {nonLues > 9 ? "9+" : nonLues}
          </span>
        ) : null}
      </button>
      {ouvert ? (
        <>
          <button
            type="button"
            aria-label="Fermer les notifications"
            className="fixed inset-0 z-[60] bg-ink/35 sm:bg-transparent"
            onClick={() => setOuvert(false)}
          />
          <div
            ref={panneau}
            id={titreId}
            role="dialog"
            aria-label="Notifications de suivi"
            className="fixed top-[4.1rem] right-3 left-3 z-[70] max-h-[min(28rem,calc(100dvh-5.5rem))] overflow-hidden border-4 border-ink bg-paper text-ink shadow-[8px_8px_0_var(--color-ink)] sm:absolute sm:top-[calc(100%+0.4rem)] sm:right-0 sm:left-auto sm:w-[min(20rem,calc(100vw-1.5rem))] sm:max-h-80"
          >
            <div className="border-b border-charbon/10 px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-terre uppercase">Suivi</p>
                  <p className="mt-0.5 font-display text-lg font-bold">Tes commandes</p>
                </div>
                <button type="button" className="min-h-10 rounded-full px-3 text-sm font-semibold text-charbon/70 sm:hidden" onClick={() => setOuvert(false)}>
                  Fermer
                </button>
              </div>
            </div>
            {alertes.length === 0 ? (
              <p className="px-4 py-5 text-sm leading-relaxed text-charbon/70">Aucune mise à jour pour l’instant. Dès que la cuisine avance, ça s’affiche ici.</p>
            ) : (
              <ul className="max-h-[min(22rem,calc(100dvh-10rem))] overflow-y-auto overscroll-contain sm:max-h-72">
                {alertes.slice(0, 12).map((alerte) => (
                  <li key={alerte.id} className="border-b border-charbon/10 last:border-0">
                    <Link
                      to={`/suivi/${alerte.cle}`}
                      className={`block px-4 py-3 transition hover:bg-sable/70 ${alerte.lu ? "" : "bg-safran/10"}`}
                      onClick={() => {
                        marquerAlertesLues(alerte.cle);
                        setOuvert(false);
                      }}
                    >
                      <p className="text-sm font-semibold">{alerte.numero}</p>
                      <p className="mt-0.5 text-sm text-terre">{libelleSuivi(alerte.statut)}</p>
                      <p className="mt-0.5 text-xs text-charbon/55">{heureCourte(alerte.le)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
