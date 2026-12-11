/** Récapitulatif du panier, des remises, frais, récompenses et totaux de commande. */
import { Link, useLocation } from "react-router-dom";
import { orderTotals, pointsAttendus } from "../donnees/fidelite";
import { getProduct } from "../donnees/plats";
import { dishImage } from "../donnees/visuels";
import { useLoyalty } from "../hooks/useFidelite";
import { restaurant } from "../donnees/restaurant";
import { useCart } from "../hooks/usePanier";
import { formatPrice } from "../outils/prix";
import { Button } from "./Bouton";
import { CartItem } from "./ArticlePanier";
import { OrderHistory } from "./HistoriqueCommandes";

export function CartPanel({ resume = false, maquette = false }: { resume?: boolean; maquette?: boolean }) {
  const location = useLocation();
  const surCommande = resume || location.pathname.startsWith("/commander");
  const { lines, subtotal, clear, fulfillment, remiseCollect, devis, adresse, recompenseId, setRecompenseId, fraisPaiementCarte, paiementEnLigne } = useCart();
  const loyalty = useLoyalty();
  const { discount, total } = orderTotals(subtotal, fulfillment, remiseCollect);
  const programme = loyalty.programme;
  const frais = devis?.ok && devis.applique ? devis.frais : 0;
  const base = Math.round((total + frais) * 100) / 100;
  const fraisCarte = paiementEnLigne.actif ? fraisPaiementCarte(base) : 0;
  const totalAffiche = base;
  const totalCarte = Math.round((base + fraisCarte) * 100) / 100;
  const points = pointsAttendus(total, frais, programme, false);
  const pointsEnLigne = pointsAttendus(total, frais, programme, true);
  const recompenses = programme.recompenses.filter((item) => item.actif !== false);
  const choisie = recompenses.find((item) => item.id === recompenseId) ?? null;
  const livraisonSansAdresse = fulfillment === "livraison" && adresse.trim().length < 8;
  const livraisonRefusee = fulfillment === "livraison" && devis?.ok === false;
  const checkoutLabel = fulfillment === "livraison" ? "Continuer la livraison" : fulfillment === "emporter" ? "Choisir mon créneau" : "Commander";

  return (
    <div className="space-y-4">
      {lines.length === 0 ? (
        <div className="border-4 border-ink bg-paper p-6 shadow-[8px_8px_0_#140d08]">
          <h2 className="font-display text-3xl font-normal uppercase">Le panier est vide.</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/70">Ajoute un plat pour lancer la commande.</p>
          <Button href="/carte" variant="vert" className="mt-5">
            Voir la carte
          </Button>
        </div>
      ) : (
        <div className={`border-4 border-ink bg-paper p-4 shadow-[8px_8px_0_#140d08] sm:p-6 ${surCommande ? "lg:sticky lg:top-24" : ""}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-3xl font-normal uppercase sm:text-4xl">{surCommande ? "Récapitulatif" : "Ton panier"}</h2>
            <button type="button" className="btn ghost sm" onClick={clear}>
              Vider
            </button>
          </div>
          <div>
            {lines.map((line) => (
              <CartItem key={line.lineId} line={line} />
            ))}
          </div>
          <dl className={`mt-4 space-y-2 bg-paper-2 px-4 py-4 text-sm ${maquette ? "rounded-2xl" : "border-2 border-ink"}`}>
            <div className="flex justify-between">
              <dt>Sous-total</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            {discount > 0 ? (
              <div className="flex justify-between font-semibold text-leaf">
                <dt>Click & collect −{Math.round(remiseCollect * 100)} %</dt>
                <dd>−{formatPrice(discount)}</dd>
              </div>
            ) : null}
            {fulfillment === "livraison" ? (
              <div className="flex justify-between gap-6">
                <dt>Frais de livraison</dt>
                <dd className="font-semibold text-right">
                  {livraisonSansAdresse
                    ? "Indique ton adresse"
                    : livraisonRefusee
                      ? "Adresse hors zone"
                      : devis?.applique
                        ? formatPrice(frais)
                        : "Aucun frais de course"}
                </dd>
              </div>
            ) : (
              <div className="flex justify-between gap-6 text-ink/70">
                <dt>{fulfillment === "surplace" ? "Sur place" : "Retrait"}</dt>
                <dd>Au restaurant</dd>
              </div>
            )}
            {fraisCarte > 0 ? (
              <div className="flex justify-between gap-6 text-ink/80">
                <dt>Frais de paiement en ligne</dt>
                <dd className="font-semibold">{formatPrice(fraisCarte)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t-2 border-ink pt-3 font-display text-2xl font-normal uppercase">
              <dt>{fraisCarte > 0 ? "Total espèces" : "Total"}</dt>
              <dd>{formatPrice(totalAffiche)}</dd>
            </div>
            {fraisCarte > 0 ? (
              <div className="flex justify-between font-display text-xl font-normal uppercase text-leaf">
                <dt>Total par carte</dt>
                <dd>{formatPrice(totalCarte)}</dd>
              </div>
            ) : null}
          </dl>
          {programme.actif ? (
            <div className="mt-3 space-y-3 border-2 border-ink bg-paper-2 px-4 py-3 text-sm">
              <p className="text-ink/80">
                Solde : <span className="font-semibold">{loyalty.points} pts</span>
                {" · "}Cette commande : {points} pts
                {pointsEnLigne > points ? ` · ${pointsEnLigne} pts en ligne` : ""}
                {" · "}
                <Link to="/fidelite" className="font-semibold text-leaf">
                  Ma fidélité
                </Link>
              </p>
              {loyalty.compte && recompenses.length > 0 ? (
                <label className="block font-semibold">
                  Récompense
                  <select
                    value={recompenseId ?? ""}
                    onChange={(event) => setRecompenseId(event.target.value || null)}
                    className="mt-1 w-full border-2 border-ink bg-paper px-3 py-2 font-normal"
                  >
                    <option value="">Aucune</option>
                    {recompenses.map((recompense) => (
                      <option key={recompense.id} value={recompense.id} disabled={loyalty.points < recompense.points}>
                        {recompense.nom} · {recompense.points} pts{loyalty.points < recompense.points ? " (solde insuffisant)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="text-ink/65">
                  <Link to="/fidelite" className="font-semibold text-leaf underline">Active ta fidélité</Link> pour utiliser tes points.
                </p>
              )}
              {choisie ? (
                <div className="space-y-2">
                  <p className="font-semibold text-leaf">
                    Récompense : {choisie.nom} (−{choisie.points} pts à la confirmation du paiement)
                  </p>
                  {choisie.productId && getProduct(choisie.productId) ? (
                    <div className="flex items-center gap-3 border-2 border-ink bg-paper px-3 py-2">
                      <img
                        src={dishImage(getProduct(choisie.productId)!)}
                        alt={getProduct(choisie.productId)!.name}
                        className="h-12 w-12 border-2 border-ink object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{getProduct(choisie.productId)!.name}</p>
                        <p className="text-xs font-bold tracking-wide text-leaf uppercase">Offert · 0,00 €</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
          {!surCommande && fulfillment === "emporter" && remiseCollect > 0 ? (
            <p className="mt-2 text-sm font-semibold text-leaf">Click & collect : −{Math.round(remiseCollect * 100)} %.</p>
          ) : null}
          {!surCommande && fulfillment === "livraison" ? (
            <p className="mt-2 text-sm text-ink/70">Paiement en ligne ou en espèces à la livraison.</p>
          ) : null}
          {!surCommande ? <p className="mt-3 text-xs leading-relaxed text-ink/60">{restaurant.priceNote}</p> : null}
          {surCommande ? null : livraisonRefusee ? (
            <p className="mt-5 border-2 border-ink bg-sun px-4 py-3 text-sm font-semibold">{devis?.message ?? "Cette adresse n'est pas desservie."}</p>
          ) : (
            <Button href="/commander" variant="vert" className="mt-5 w-full">
              {checkoutLabel}
            </Button>
          )}
        </div>
      )}
      {surCommande || maquette ? null : <OrderHistory />}
    </div>
  );
}
