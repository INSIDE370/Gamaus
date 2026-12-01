// Conditions générales de vente applicables aux commandes passées sur le site.
import { Link } from "react-router-dom";
import { restaurant } from "../donnees/restaurant";
import { usePageMeta } from "../outils/referencement";

export function ConditionsPage() {
  usePageMeta(
    "Conditions générales de vente | GAMAUS",
    "Conditions générales de vente GAMAUS : commandes en ligne, livraison, click & collect, paiement et annulation.",
    "/conditions-generales",
  );

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-8">
      <p className="text-xs font-extrabold tracking-[0.18em] text-fire uppercase">Juridique</p>
      <h1 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
        Conditions générales de vente
      </h1>
      <p className="mt-3 text-sm font-medium text-ink/70">Dernière mise à jour : novembre 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink/85">
        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">1. Objet</h2>
          <p className="mt-2">
            Les présentes conditions régissent les commandes passées sur le site GAMAUS (livraison, click &amp; collect
            et sur place). En validant une commande, tu acceptes ces conditions.
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">2. Produits et prix</h2>
          <p className="mt-2">
            Les plats, descriptions et prix affichés sont ceux de la carte en vigueur. Les prix sont en euros TTC.
            Des frais de paiement en ligne (1,5&nbsp;% + 0,25&nbsp;€) peuvent s’ajouter en cas de règlement par carte.
            Les frais de course pour la livraison, s’ils s’appliquent, sont indiqués avant validation selon les réglages
            du restaurant.
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">3. Commande</h2>
          <p className="mt-2">
            Tu choisis tes plats, le mode (livraison, emporter ou sur place), puis tu confirmes tes coordonnées. Une
            commande n’est définitive qu’après enregistrement côté restaurant. Pour le paiement en ligne, elle n’est
            considérée comme payée qu’après confirmation Stripe.
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">4. Paiement</h2>
          <p className="mt-2">
            Paiement par carte via Stripe, ou en espèces selon le mode choisi (notamment à la livraison ou au
            restaurant). Le restaurant peut refuser une commande en cas d’anomalie de paiement ou d’adresse hors zone.
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">5. Livraison et retrait</h2>
          <p className="mt-2">
            Les délais indiqués sont estimatifs. Le click &amp; collect et le sur place se font aux adresses GAMAUS
            publiées sur le site. Un créneau demandé n’est pas une réservation garantie tant qu’il n’est pas confirmé
            par le restaurant.
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">6. Annulation et réclamations</h2>
          <p className="mt-2">
            Dès que la préparation a commencé, une annulation peut être refusée. Pour un problème sur une commande,
            contacte le restaurant au{" "}
            <a className="font-bold text-leaf underline" href={`tel:${restaurant.phoneTel}`}>
              {restaurant.phoneDisplay}
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">7. Données personnelles</h2>
          <p className="mt-2">
            Le traitement des données liées à la commande et à la fidélité est décrit dans la{" "}
            <Link to="/confidentialite" className="font-bold text-leaf underline">
              politique de confidentialité
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="font-sans text-lg font-extrabold text-ink">8. Droit applicable</h2>
          <p className="mt-2">
            Les présentes conditions sont régies par le droit français. En cas de litige, une solution amiable sera
            recherchée avant toute action.
          </p>
        </section>
      </div>
    </article>
  );
}
