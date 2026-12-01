// Courbe du tableau de bord : visualise les commandes et encaissements jour par jour.
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatPrice } from "../../outils/prix";

type Jour = { jour: string; commandes: number; encaissements: number };
type Point = { x: number; y: number };
type Segment = { x0: number; y0: number; x1: number; y1: number; c1y: number; c2y: number };

const hauteur = 220;

function dateCourte(jour: string) {
  const date = new Date(`${jour}T12:00:00+01:00`);
  if (Number.isNaN(date.getTime())) return jour;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" }).format(date);
}

function dateLue(jour: string) {
  const date = new Date(`${jour}T12:00:00+01:00`);
  if (Number.isNaN(date.getTime())) return jour;
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(date);
}

function tangentes(points: Point[]) {
  // Les tangentes sont bornées pour lisser la courbe sans dépasser les valeurs observées.
  const n = points.length;
  const pente: number[] = [];
  const pas: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    pas[i] = points[i + 1].x - points[i].x || 1;
    pente[i] = (points[i + 1].y - points[i].y) / pas[i];
  }
  const tangente = pente.slice();
  for (let i = 1; i < n - 1; i += 1) {
    tangente[i] = pente[i - 1] * pente[i] <= 0 ? 0 : (pente[i - 1] + pente[i]) / 2;
  }
  for (let i = 0; i < n - 1; i += 1) {
    if (Math.abs(pente[i]) < 1e-6) {
      tangente[i] = 0;
      tangente[i + 1] = 0;
      continue;
    }
    const a = tangente[i] / pente[i];
    const b = tangente[i + 1] / pente[i];
    const somme = a * a + b * b;
    if (somme > 9) {
      const tau = 3 / Math.sqrt(somme);
      tangente[i] = tau * a * pente[i];
      tangente[i + 1] = tau * b * pente[i];
    }
  }
  return { pas, tangente };
}

function ordonnee(segment: Segment, x: number) {
  const t = segment.x1 === segment.x0 ? 0 : Math.min(1, Math.max(0, (x - segment.x0) / (segment.x1 - segment.x0)));
  const u = 1 - t;
  return u * u * u * segment.y0 + 3 * u * u * t * segment.c1y + 3 * u * t * t * segment.c2y + t * t * t * segment.y1;
}

export function CourbeJours({ jours, chiffres }: { jours: Jour[]; chiffres: boolean }) {
  const degrade = useId().replace(/:/g, "");
  const cadre = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(0);
  const [xAffiche, setXAffiche] = useState<number | null>(null);
  const cibleX = useRef<number | null>(null);
  const xActuel = useRef<number | null>(null);
  const boucle = useRef<number | null>(null);

  useEffect(() => {
    const element = cadre.current;
    if (!element) return;
    const observer = new ResizeObserver((entrees) => {
      const mesure = entrees[0]?.contentRect.width ?? 0;
      if (mesure > 0) setLargeur(Math.round(mesure));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => {
    if (boucle.current != null) cancelAnimationFrame(boucle.current);
  }, []);

  const dessin = useMemo(() => {
    if (largeur < 40 || jours.length === 0) return null;
    const marge = { gauche: 36, droite: 28, haut: 18, bas: 32 };
    const plotGauche = marge.gauche;
    const plotDroite = largeur - marge.droite;
    const plotHaut = marge.haut;
    const plotBas = hauteur - marge.bas;
    const max = Math.max(1, ...jours.map((jour) => jour.commandes));
    const xDe = (index: number) => (jours.length === 1 ? (plotGauche + plotDroite) / 2 : plotGauche + (index / (jours.length - 1)) * (plotDroite - plotGauche));
    const yDe = (valeur: number) => plotBas - (valeur / max) * (plotBas - plotHaut);
    const points = jours.map((jour, index) => ({ x: xDe(index), y: yDe(jour.commandes), index }));
    const { pas, tangente } = points.length > 1 ? tangentes(points) : { pas: [], tangente: [] };
    const segments: Segment[] = points.slice(0, -1).map((point, index) => {
      const suivant = points[index + 1];
      return {
        x0: point.x,
        y0: point.y,
        x1: suivant.x,
        y1: suivant.y,
        c1y: point.y + (tangente[index] * pas[index]) / 3,
        c2y: suivant.y - (tangente[index + 1] * pas[index]) / 3,
      };
    });
    const ligne = segments.length === 0
      ? `M ${plotGauche} ${points[0].y} L ${plotDroite} ${points[0].y}`
      : segments.map((segment, index) => `${index === 0 ? `M ${segment.x0} ${segment.y0}` : ""} C ${segment.x0 + (segment.x1 - segment.x0) / 3} ${segment.c1y}, ${segment.x1 - (segment.x1 - segment.x0) / 3} ${segment.c2y}, ${segment.x1} ${segment.y1}`).join(" ");
    const aire = `${ligne} L ${plotDroite} ${plotBas} L ${plotGauche} ${plotBas} Z`;
    const pasEtiquette = Math.max(1, Math.ceil(jours.length / 5));
    const etiquettes = points.filter((_, index) => index % pasEtiquette === 0);
    const dernier = points[points.length - 1];
    if (dernier && etiquettes.at(-1)?.index !== dernier.index) {
      if (etiquettes.length > 0 && dernier.x - etiquettes[etiquettes.length - 1].x < 52) etiquettes.pop();
      etiquettes.push(dernier);
    }
    return { points, segments, ligne, aire, max, plotGauche, plotDroite, plotHaut, plotBas, etiquettes };
  }, [jours, largeur]);

  function animerVers(x: number | null) {
    cibleX.current = x;
    if (boucle.current != null) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      const but = cibleX.current;
      if (but == null) {
        xActuel.current = null;
        setXAffiche(null);
        boucle.current = null;
        return;
      }
      const actuel = xActuel.current ?? but;
      const suivant = reduit ? but : actuel + (but - actuel) * 0.22;
      const fini = Math.abs(but - suivant) < 0.35;
      const valeur = fini ? but : suivant;
      xActuel.current = valeur;
      setXAffiche(valeur);
      boucle.current = fini ? null : requestAnimationFrame(tick);
    };
    boucle.current = requestAnimationFrame(tick);
  }

  function suivre(event: PointerEvent<SVGSVGElement>) {
    if (!dessin) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * largeur;
    animerVers(Math.min(dessin.plotDroite, Math.max(dessin.plotGauche, x)));
  }

  function auClavier(event: KeyboardEvent<HTMLDivElement>) {
    if (!dessin || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const depart = xActuel.current ?? dessin.points[0].x;
    let index = dessin.points.reduce((meilleur, point, position) => Math.abs(point.x - depart) < Math.abs(dessin.points[meilleur].x - depart) ? position : meilleur, 0);
    if (event.key === "Home") index = 0;
    if (event.key === "End") index = dessin.points.length - 1;
    if (event.key === "ArrowLeft") index = Math.max(0, index - 1);
    if (event.key === "ArrowRight") index = Math.min(dessin.points.length - 1, index + 1);
    animerVers(dessin.points[index].x);
  }

  const suivi = dessin && xAffiche != null
    ? (() => {
        const segment = dessin.segments.find((item) => xAffiche <= item.x1) ?? dessin.segments.at(-1);
        const y = segment ? ordonnee(segment, xAffiche) : dessin.points[0].y;
        const index = dessin.points.reduce((meilleur, point, position) => Math.abs(point.x - xAffiche) < Math.abs(dessin.points[meilleur].x - xAffiche) ? position : meilleur, 0);
        return { x: xAffiche, y, jour: jours[index] };
      })()
    : null;

  const periode = jours.length > 1 ? `${dateCourte(jours[0].jour)} – ${dateCourte(jours[jours.length - 1].jour)}` : dateCourte(jours[0]?.jour ?? "");

  return (
    <div
      ref={cadre}
      tabIndex={0}
      role="group"
      aria-label="Courbe des commandes par jour. Flèches gauche et droite pour parcourir les jours."
      onKeyDown={auClavier}
      onBlur={() => animerVers(null)}
      className="rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-vert"
    >
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-bold">Par jour</h2>
        <p className="text-sm text-charbon/50">{periode}</p>
      </div>
      <div className="relative mt-2">
        {dessin ? (
          <svg
            viewBox={`0 0 ${largeur} ${hauteur}`}
            className="h-[220px] w-full touch-pan-y"
            style={{ fontFamily: "inherit" }}
            onPointerEnter={suivre}
            onPointerMove={suivre}
            onPointerLeave={() => animerVers(null)}
          >
            <defs>
              <linearGradient id={degrade} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2f6e3c" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#2f6e3c" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[dessin.max, Math.round(dessin.max / 2)].filter((niveau, index, liste) => niveau > 0 && liste.indexOf(niveau) === index).map((niveau) => {
              const y = dessin.plotBas - (niveau / dessin.max) * (dessin.plotBas - dessin.plotHaut);
              return (
                <g key={niveau}>
                  <line x1={dessin.plotGauche} x2={dessin.plotDroite} y1={y} y2={y} stroke="#171513" strokeOpacity="0.08" />
                  <text x="0" y={y + 4} fill="#171513" fillOpacity="0.45" fontSize="12">{niveau}</text>
                </g>
              );
            })}
            <line x1={dessin.plotGauche} x2={dessin.plotDroite} y1={dessin.plotBas} y2={dessin.plotBas} stroke="#171513" strokeOpacity="0.12" />
            <path d={dessin.aire} fill={`url(#${degrade})`} className="courbe-aire" />
            <path d={dessin.ligne} fill="none" stroke="#2f6e3c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="courbe-jour" />
            {dessin.points.filter((point) => jours[point.index].commandes > 0).map((point) => (
              <circle key={point.index} cx={point.x} cy={point.y} r="2.5" fill="#2f6e3c" />
            ))}
            {suivi ? (
              <g>
                <line x1={suivi.x} x2={suivi.x} y1={dessin.plotHaut} y2={dessin.plotBas} stroke="#171513" strokeOpacity="0.18" />
                <circle cx={suivi.x} cy={suivi.y} r="14" fill="#2f6e3c" fillOpacity="0.12" />
                <circle cx={suivi.x} cy={suivi.y} r="5.5" fill="#f5efe5" stroke="#2f6e3c" strokeWidth="2.5" />
              </g>
            ) : null}
            {dessin.etiquettes.map((point) => (
              <text key={point.index} x={point.x} y={hauteur - 8} textAnchor="middle" fill="#171513" fillOpacity="0.5" fontSize="12">
                {dateCourte(jours[point.index].jour)}
              </text>
            ))}
          </svg>
        ) : <div className="h-[220px]" />}
        {suivi && dessin ? (
          <div
            className="pointer-events-none absolute z-10 min-w-36 rounded-2xl bg-charbon px-3 py-2 text-ivoire shadow-carte"
            style={{
              left: `${Math.min(78, Math.max(22, (suivi.x / largeur) * 100))}%`,
              top: `${(suivi.y / hauteur) * 100}%`,
              transform: suivi.y < 72 ? "translate(-50%, 16px)" : "translate(-50%, calc(-100% - 14px))",
            }}
          >
            <p className="text-xs capitalize text-ivoire/70">{dateLue(suivi.jour.jour)}</p>
            <p className="text-sm font-semibold">{suivi.jour.commandes} commande{suivi.jour.commandes > 1 ? "s" : ""}</p>
            {chiffres ? <p className="text-xs text-safran">{formatPrice(suivi.jour.encaissements)}</p> : null}
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {suivi ? `${dateLue(suivi.jour.jour)}, ${suivi.jour.commandes} commandes${chiffres ? `, ${formatPrice(suivi.jour.encaissements)}` : ""}` : ""}
      </p>
      <table className="sr-only">
        <caption>Commandes par jour</caption>
        <thead>
          <tr>
            <th>Jour</th>
            <th>Commandes</th>
            {chiffres ? <th>Encaissé</th> : null}
          </tr>
        </thead>
        <tbody>
          {jours.map((jour) => (
            <tr key={jour.jour}>
              <td>{dateLue(jour.jour)}</td>
              <td>{jour.commandes}</td>
              {chiffres ? <td>{formatPrice(jour.encaissements)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
