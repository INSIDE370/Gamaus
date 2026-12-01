// Espace fidélité client : activation du compte, solde de points et récompenses disponibles.
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { nextReward, pointsMessage } from "../donnees/fidelite";
import { spots } from "../donnees/lieux";
import { useLoyalty } from "../hooks/useFidelite";
import { usePageMeta } from "../outils/referencement";

const champ =
  "mt-2 w-full border-2 border-ink bg-white px-4 py-3 text-base text-ink outline-none placeholder:text-ink/40 focus:border-fire focus:ring-2 focus:ring-sun/50";

const carte = "border-2 border-ink bg-white p-5 shadow-[4px_4px_0_#140d08]";

export function LoyaltyPage() {
  const loyalty = useLoyalty();
  const programme = loyalty.programme;
  const paliers = [...programme.recompenses].filter((item) => item.actif !== false).sort((a, b) => a.points - b.points);
  const [telephone, setTelephone] = useState(loyalty.telephone);
  const [nom, setNom] = useState(loyalty.compte?.nom ?? "");
  const [birthday, setBirthday] = useState(loyalty.compte?.birthday ?? "");
  const [noted, setNoted] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const sommet = paliers[paliers.length - 1]?.points ?? 1;
  const progress = Math.min(100, (loyalty.points / sommet) * 100);
  const prochain = nextReward(loyalty.points, paliers);
  const titrePoints =
    programme.pointsParEuro === 0
      ? "Les euros n'ajoutent pas de points"
      : programme.pointsParEuro === 1
        ? "1 € = 1 point"
        : `1 € = ${programme.pointsParEuro} points`;

  usePageMeta(
    "Fidélité | GAMAUS",
    "Programme fidélité GAMAUS : cumule des points à chaque commande et débloque des récompenses.",
    "/fidelite",
  );

  async function activer(event: FormEvent) {
    event.preventDefault();
    // Le numéro de téléphone relie les commandes au même compte fidélité.
    setEnvoi(true);
    setNoted("");
    const erreur = await loyalty.activer(telephone, nom, birthday || undefined);
    setNoted(erreur ?? "Compte fidélité activé. Tes points suivent ce numéro.");
    setEnvoi(false);
  }

  async function sauverAnniversaire(event: FormEvent) {
    event.preventDefault();
    setEnvoi(true);
    const erreur = await loyalty.setBirthday(birthday);
    setNoted(erreur ?? "Date enregistrée sur ton compte.");
    setEnvoi(false);
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-12">
      <div className="menu-rise grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,20rem)]">
        <div className="border-4 border-ink bg-ink px-6 py-7 text-paper shadow-[8px_8px_0_#ff4a1c] md:px-8 md:py-8">
          <p className="text-xs font-extrabold tracking-[0.18em] text-sun uppercase">Fidélité GAMAUS</p>
          <h1 className="mt-3 font-sans text-3xl leading-tight font-extrabold tracking-tight text-paper md:text-4xl">
            {programme.actif ? titrePoints : "Programme en pause"}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed font-medium text-paper/85">
            Active ton compte avec ton téléphone. Les points sont crédités après paiement confirmé
            {programme.exclureFraisLivraison ? ", hors frais de livraison" : ""}.
            {programme.minimumCommande > 0
              ? ` Minimum ${programme.minimumCommande.toFixed(2).replace(".", ",")} €.`
              : ""}
          </p>
          <p className="mt-6 text-base leading-snug font-bold text-sun">{pointsMessage(loyalty.points, paliers)}</p>
          <div className="mt-5 h-2.5 overflow-hidden border border-paper/30 bg-paper/15" aria-hidden="true">
            <div className="h-full bg-sun" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs font-semibold text-paper/70">
            {prochain
              ? `Prochain palier : ${prochain.nom} (${prochain.points} pts)`
              : paliers.length
                ? "Tous les paliers sont atteints."
                : "Aucune récompense pour le moment."}
          </p>
        </div>
        <div className="flex flex-col justify-between border-4 border-ink bg-leaf px-6 py-7 text-paper shadow-[8px_8px_0_#140d08]">
          <p className="text-xs font-extrabold tracking-[0.18em] text-sun uppercase">Ton solde</p>
          <p className="mt-3 font-display text-6xl leading-none text-paper">{loyalty.points}</p>
          <p className="mt-2 text-sm font-semibold text-paper/85">{loyalty.points > 1 ? "points" : "point"}</p>
          {loyalty.compte ? (
            <p className="mt-6 text-sm font-medium text-paper/90">
              {loyalty.compte.telephone}
              {loyalty.compte.nom ? ` · ${loyalty.compte.nom}` : ""}
            </p>
          ) : (
            <p className="mt-6 text-sm font-medium text-paper/85">Active ton compte pour cumuler sur toutes tes commandes.</p>
          )}
        </div>
      </div>

      {!loyalty.compte ? (
        <form
          onSubmit={(event) => void activer(event)}
          className="menu-rise mt-6 space-y-4 border-4 border-ink bg-white p-5 shadow-[8px_8px_0_#140d08] sm:p-6"
        >
          <h2 className="font-sans text-2xl font-extrabold tracking-tight text-ink">Activer ma fidélité</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold text-ink">
              Téléphone
              <input
                required
                value={telephone}
                onChange={(event) => setTelephone(event.target.value)}
                className={champ}
                placeholder="06…"
              />
            </label>
            <label className="block text-sm font-bold text-ink">
              Prénom
              <input
                value={nom}
                onChange={(event) => setNom(event.target.value)}
                className={champ}
                placeholder="Ton prénom"
              />
            </label>
          </div>
          <button type="submit" disabled={envoi} className="btn leaf disabled:opacity-60">
            {envoi ? "Activation…" : "Activer"}
          </button>
        </form>
      ) : null}

      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {paliers.map((reward) => {
          const unlocked = loyalty.points >= reward.points;
          return (
            <li
              key={reward.id}
              className={`flex flex-col border-2 border-ink p-5 shadow-[4px_4px_0_#140d08] ${
                unlocked ? "bg-sun text-ink" : "bg-white text-ink"
              }`}
            >
              <p className={`text-xs font-extrabold tracking-[0.16em] uppercase ${unlocked ? "text-ink" : "text-fire"}`}>
                {reward.points} points
              </p>
              <h2 className="mt-2 font-sans text-xl leading-snug font-extrabold tracking-tight">{reward.nom}</h2>
              <p className="mt-2 text-sm leading-relaxed font-medium text-ink/75">{reward.detail}</p>
              {reward.produit ? <p className="mt-2 text-xs font-bold">Produit : {reward.produit}</p> : null}
              <p className="mt-auto pt-4 text-sm font-extrabold">
                {unlocked ? "Débloqué" : `Encore ${reward.points - loyalty.points} points`}
              </p>
              {unlocked && loyalty.compte ? (
                <button
                  type="button"
                  className="mt-3 self-start text-sm font-bold underline decoration-2 underline-offset-4"
                  onClick={() => {
                    void loyalty.utiliserRecompense(reward.id).then((erreur) => {
                      setNoted(erreur ?? `Récompense utilisée : ${reward.nom}.`);
                    });
                  }}
                >
                  Utiliser maintenant
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      <h2 className="mt-12 font-sans text-2xl font-extrabold tracking-tight text-ink md:text-3xl">Bonus</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        <li className={carte}>
          <p className="text-xs font-extrabold tracking-[0.16em] text-fire uppercase">+{programme.bonusEnLigne} points</p>
          <h3 className="mt-2 font-sans text-xl font-extrabold tracking-tight text-ink">Paiement en ligne</h3>
          <p className="mt-2 text-sm leading-relaxed font-medium text-ink/75">
            Ajoutés automatiquement après confirmation Stripe.
          </p>
        </li>
        <li className={carte}>
          <p className="text-xs font-extrabold tracking-[0.16em] text-fire uppercase">+{programme.bonusAvis} points</p>
          <h3 className="mt-2 font-sans text-xl font-extrabold tracking-tight text-ink">Avis Google</h3>
          <p className="mt-2 text-sm leading-relaxed font-medium text-ink/75">Un avis, une fois.</p>
          <p className="mt-3 flex flex-col gap-1 text-sm font-bold">
            {spots.map((spot) => (
              <a
                key={spot.id}
                className="text-leaf underline decoration-2 underline-offset-2 hover:text-fire"
                href={spot.reviewsHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {spot.city}
              </a>
            ))}
          </p>
          <button
            type="button"
            className="mt-4 text-sm font-bold text-leaf underline decoration-2 underline-offset-4 disabled:text-ink/35 disabled:no-underline"
            disabled={!loyalty.compte || loyalty.compte.reviewClaimed || !programme.actif}
            onClick={() => {
              void loyalty.claimReview().then((erreur) => setNoted(erreur ?? `+${programme.bonusAvis} points pour ton avis.`));
            }}
          >
            {loyalty.compte?.reviewClaimed ? "Avis déjà compté" : "J’ai laissé un avis"}
          </button>
        </li>
        <li className={carte}>
          <p className="text-xs font-extrabold tracking-[0.16em] text-fire uppercase">+{programme.bonusAnniversaire} points</p>
          <h3 className="mt-2 font-sans text-xl font-extrabold tracking-tight text-ink">Anniversaire</h3>
          <p className="mt-2 text-sm leading-relaxed font-medium text-ink/75">Le jour J, une fois par an.</p>
          <form className="mt-4" onSubmit={(event) => void sauverAnniversaire(event)}>
            <label className="block text-sm font-bold text-ink" htmlFor="birthday">
              Ta date
              <input
                id="birthday"
                type="date"
                required
                value={birthday}
                onChange={(event) => setBirthday(event.target.value)}
                className={champ}
              />
            </label>
            <button
              type="submit"
              disabled={!loyalty.compte || envoi}
              className="mt-3 text-sm font-bold text-leaf underline decoration-2 underline-offset-4 disabled:text-ink/35 disabled:no-underline"
            >
              Enregistrer
            </button>
          </form>
          {loyalty.birthdayReady ? (
            <button
              type="button"
              className="btn sun sm mt-3"
              onClick={() => {
                void loyalty.claimBirthday().then((erreur) =>
                  setNoted(erreur ?? `+${programme.bonusAnniversaire} points. Bon anniversaire.`),
                );
              }}
            >
              Prendre mon bonus
            </button>
          ) : null}
        </li>
      </ul>

      {loyalty.compte && loyalty.compte.mouvements.length > 0 ? (
        <div className="mt-12">
          <h2 className="font-sans text-2xl font-extrabold tracking-tight text-ink md:text-3xl">Historique</h2>
          <ul className="mt-4 divide-y-2 divide-ink/10 overflow-hidden border-2 border-ink bg-white shadow-[4px_4px_0_#140d08]">
            {loyalty.compte.mouvements.map((mouvement) => (
              <li key={mouvement.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-bold text-ink">{mouvement.detail}</p>
                  <p className="text-ink/60">
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Europe/Paris",
                    }).format(new Date(mouvement.le))}
                  </p>
                </div>
                <p className={`font-extrabold tabular-nums ${mouvement.delta >= 0 ? "text-leaf" : "text-fire"}`}>
                  {mouvement.delta >= 0 ? "+" : ""}
                  {mouvement.delta}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {noted ? (
        <p className="mt-6 border-2 border-ink bg-sun px-4 py-3 text-sm font-bold text-ink">{noted}</p>
      ) : null}
      <p className="mt-8 text-sm font-medium text-ink/75">
        Tu peux aussi choisir une récompense dans le{" "}
        <Link to="/panier" className="font-bold text-leaf underline decoration-2 underline-offset-4 hover:text-fire">
          panier
        </Link>{" "}
        avant de commander.
      </p>
    </section>
  );
}
