/** Présentation imprimable d’une facture, de son règlement et de ses lignes. */
import type { VueFacture } from "../outils/calculCommande";
import { formatPrice } from "../outils/prix";
import { nomMarqueCarte, texteReglement } from "../outils/reglementTexte";
import { LogoMastercard, LogoVisa } from "./ChoixCarte";

const modes = {
  livraison: "Livraison",
  emporter: "Click & collect",
  surplace: "Sur place",
} as const;

function dateFacture(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

function texteCreneau(valeur: string | null, factureConfirme = false) {
  if (!valeur) return "Aucun créneau demandé.";
  const [jour, heure] = valeur.split(" ");
  const date = new Date(`${jour}T12:00:00+01:00`);
  if (!heure || Number.isNaN(date.getTime())) return `${valeur}. Souhait, pas une réservation.`;
  const jourTexte = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long" }).format(date);
  return factureConfirme ? `${jourTexte} à ${heure}. Créneau tenu.` : `${jourTexte} à ${heure}. Souhait, pas une réservation.`;
}

function BlocPaiementCarte({ facture, compact }: { facture: VueFacture; compact: boolean }) {
  if (facture.reglement !== "en_ligne") return null;
  const marque = facture.carte?.marque?.toLowerCase() ?? "";
  return (
    <div className={`mt-3 border-2 border-ink bg-paper-2 ${compact ? "px-3 py-2.5" : "px-4 py-3"}`}>
      <div className="flex items-center gap-2.5">
        <span className="flex items-center gap-1">
          {marque === "mastercard" || !marque ? <LogoMastercard /> : null}
          {marque === "visa" || !marque ? <LogoVisa /> : null}
          {marque && marque !== "visa" && marque !== "mastercard" ? (
            <span className="text-xs font-bold tracking-wide text-ink/70 uppercase">{nomMarqueCarte(marque)}</span>
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`font-semibold ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>Paiement par carte</p>
          <p className={`text-ink/70 ${compact ? "text-[11px] sm:text-xs" : "text-xs"}`}>{texteReglement(facture)}</p>
        </div>
      </div>
    </div>
  );
}

export function RecapFacture({ facture, compact = false }: { facture: VueFacture; compact?: boolean }) {
  return (
    <article className={`h-full border-4 border-ink bg-paper shadow-[8px_8px_0_#140d08] ${compact ? "p-4 sm:p-5" : "p-5 sm:p-8"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/logo-gamaus.png"
            alt="Logo GAMAUS"
            width={compact ? 52 : 72}
            height={compact ? 52 : 72}
            className={`rounded-full border-2 border-ink object-cover ${compact ? "h-12 w-12" : "h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]"}`}
          />
          <div className="min-w-0">
            <p className="font-display text-xs tracking-[0.16em] text-fire uppercase sm:text-sm">Facture</p>
            <h2 className={`mt-0.5 font-display font-normal uppercase ${compact ? "text-xl sm:text-2xl" : "text-3xl"}`}>{facture.numero}</h2>
          </div>
        </div>
        <p className={`shrink-0 text-right text-ink/70 ${compact ? "text-[11px] sm:text-xs" : "text-sm"}`}>{dateFacture(facture.creeLe)}</p>
      </div>
      <p className={`mt-3 font-semibold ${compact ? "text-sm" : ""}`}>{facture.restaurant}</p>
      <p className={`mt-0.5 ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>{modes[facture.fulfillment]} · {texteReglement(facture)}</p>
      <BlocPaiementCarte facture={facture} compact={compact} />
      <p className={`mt-3 ${compact ? "text-sm" : ""}`}>
        {facture.nom}
        <span className="text-ink/60"> · </span>
        {facture.telephone}
      </p>
      {facture.adresse ? <p className={`mt-0.5 ${compact ? "text-sm" : ""}`}>{facture.adresse}</p> : null}
      <p className={`mt-1.5 text-ink/70 ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>{texteCreneau(facture.creneauSouhaite, facture.creneauConfirme === true)}</p>
      <table className={`w-full ${compact ? "mt-4 text-xs sm:text-sm" : "mt-6 text-sm"}`}>
        <thead>
          <tr className="border-b border-ink/20 text-left text-[10px] tracking-[0.08em] text-ink/55 uppercase sm:text-xs">
            <th className="py-2 font-bold">Plat</th>
            <th className="py-2 text-right font-bold">Prix</th>
          </tr>
        </thead>
        <tbody>
          {facture.lines.map((ligne, index) => (
            <tr key={`${ligne.nom}-${index}`} className="border-b border-ink/20">
              <td className={`pr-3 ${compact ? "py-2" : "py-3"}`}>
                <span className="font-semibold">{ligne.quantity} × {ligne.nom}</span>
                {ligne.options.length > 0 ? <span className="mt-0.5 block text-ink/60">{ligne.options.join(", ")}</span> : null}
              </td>
              <td className={`text-right font-semibold whitespace-nowrap ${compact ? "py-2" : "py-3"}`}>{formatPrice(ligne.prixUnitaire * ligne.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className={`space-y-1.5 ${compact ? "mt-3 text-xs sm:text-sm" : "mt-4 text-sm"}`}>
        <div className="flex justify-between">
          <dt>Sous-total</dt>
          <dd className="font-semibold">{formatPrice(facture.sousTotal)}</dd>
        </div>
        {facture.remise > 0 ? (
          <div className="flex justify-between font-semibold text-leaf">
            <dt>Remise click & collect</dt>
            <dd>−{formatPrice(facture.remise)}</dd>
          </div>
        ) : null}
        {(facture.fraisPaiement ?? 0) > 0 ? (
          <div className="flex justify-between">
            <dt>Frais de paiement en ligne</dt>
            <dd className="font-semibold">{formatPrice(facture.fraisPaiement ?? 0)}</dd>
          </div>
        ) : null}
        <div className={`flex justify-between border-t border-ink/20 pt-2.5 font-display font-normal uppercase ${compact ? "text-xl" : "text-2xl"}`}>
          <dt>Total</dt>
          <dd>{formatPrice(facture.total)}</dd>
        </div>
      </dl>
      <p className={`mt-3 font-semibold ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>{texteReglement(facture)}</p>
      {facture.fulfillment === "livraison" && (facture.fraisLivraison ?? 0) > 0 ? (
        <p className={`mt-1.5 font-semibold ${compact ? "text-xs sm:text-sm" : "text-sm"}`}>Frais de course {formatPrice(facture.fraisLivraison ?? 0)}</p>
      ) : null}
      {facture.fulfillment === "livraison" && (facture.fraisLivraison ?? 0) <= 0 ? (
        <p className={`mt-1.5 leading-relaxed text-ink/70 ${compact ? "text-xs" : "text-sm"}`}>
          Ce total est le tarif livraison des plats. Les frais de course ne sont pas ajoutés : le restaurant te les confirme.
        </p>
      ) : null}
    </article>
  );
}
