// Pages juridiques : regroupe les mentions légales et les informations de confidentialité du site.
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { usePageMeta } from "../outils/referencement";

export function MentionsPage() {
  usePageMeta(
    "Mentions légales | GAMAUS",
    `Mentions légales du site GAMAUS, restaurant africain au ${restaurant.address.street} à ${restaurant.address.city}.`,
    "/mentions-legales",
  );

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-8">
      <h1 className="font-display text-5xl font-extrabold">Mentions légales</h1>
      <div className="mt-8 space-y-4 leading-relaxed text-charbon/80">
        <p>
          Le site présente GAMAUS, avec deux restaurants :{" "}
          {spots.map((spot, index) => (
            <span key={spot.id}>
              {index > 0 ? " et " : ""}
              {spot.street}, {spot.postalCode} {spot.city}
            </span>
          ))}
          .
        </p>
        <p>
          Téléphone : <a className="underline" href={`tel:${restaurant.phoneTel}`}>{restaurant.phoneDisplay}</a>
        </p>
        <p>
          La livraison, le click & collect et le sur place se commandent sur le site. La livraison se règle en ligne ou en espèces.
        </p>
        <p>
          Les informations d’éditeur (forme juridique, SIRET, directeur de la publication) seront complétées par l’établissement. Elles ne sont pas affichées tant qu’elles ne sont pas fournies.
        </p>
      </div>
    </article>
  );
}

export function PrivacyPage() {
  usePageMeta(
    "Politique de confidentialité | GAMAUS",
    "Politique de confidentialité du site GAMAUS : panier local, commandes et fidélité sur le serveur du restaurant.",
    "/confidentialite",
  );

  return (
    <article className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-12">
      <div className="grid items-stretch overflow-hidden rounded-[1.6rem] bg-white shadow-carte lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col justify-center px-6 py-7 md:px-8 md:py-8">
          <p className="text-xs font-bold tracking-[0.18em] text-terre uppercase">Confidentialité</p>
          <h1 className="mt-2 font-display text-4xl leading-none font-bold tracking-[0.08em] md:text-5xl">Politique de confidentialité</h1>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-charbon/80">
            <p>
              Sur ton appareil, le navigateur garde surtout le panier, le mode de commande, l’adresse saisie et le numéro utilisé pour la fidélité. Tu peux effacer ces données dans les réglages du navigateur : le panier disparaît, mais les commandes déjà payées et les points restent chez GAMAUS.
            </p>
            <p>
              Quand tu commandes ou que tu actives la fidélité, le serveur enregistre la commande, le paiement (via Stripe si tu paies par carte), le téléphone, le nom, et éventuellement l’e-mail ou la date d’anniversaire liés au programme. Ces infos servent à préparer la commande, au suivi et aux points.
            </p>
            <p>
              Le site n’utilise pas de cookie publicitaire. Stripe a sa propre politique pour le paiement en ligne.
            </p>
            <p>
              Pour une question sur tes données, appelle le restaurant au{" "}
              <a className="font-semibold text-terre" href={`tel:${restaurant.phoneTel}`}>{restaurant.phoneDisplay}</a>.
            </p>
          </div>
        </div>
        <div className="grid min-h-72 place-items-center bg-[#f5b400] p-4">
          <img
            src="/images/confidentialite.jpg"
            alt="Trois personnes en tissu wax autour d'un pousse-pousse, sur fond jaune"
            className="max-h-[34rem] w-full object-contain"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
    </article>
  );
}

export function CookiesPage() {
  usePageMeta(
    "Cookies | GAMAUS",
    "GAMAUS n’utilise pas de cookie publicitaire. Le panier reste dans le navigateur ; commandes et fidélité sont sur le serveur.",
    "/cookies",
  );

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:px-8">
      <h1 className="font-display text-5xl font-extrabold">Cookies</h1>
      <div className="mt-8 space-y-4 leading-relaxed text-charbon/80">
        <p>Le site n’utilise pas de cookie publicitaire.</p>
        <p>
          Au premier passage, un bandeau te demande si tu acceptes une mesure d’audience anonyme (Plausible). Les
          choix essentiels (panier, mode, adresse, numéro fidélité) restent dans le navigateur même si tu refuses la
          mesure. Tu peux effacer ces données locales dans les réglages du navigateur.
        </p>
        <p>
          Les points, l’historique fidélité et les commandes confirmées sont enregistrés côté restaurant. Les effacer dans le navigateur ne les supprime pas du serveur.
        </p>
      </div>
    </article>
  );
}
