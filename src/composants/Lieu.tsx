/** Coordonnées du restaurant, horaires et principaux appels à l’action. */
import { restaurant } from "../donnees/restaurant";
import { Button } from "./Bouton";
import { OpeningHours } from "./HorairesOuverture";

export function Location({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { address } = restaurant;
  const light = tone === "light";
  const text = light ? "text-charbon" : "text-ivoire";
  const muted = light ? "text-charbon/70" : "text-ivoire/70";
  const card = light ? "bg-white text-charbon shadow-carte" : "bg-charbon-soft text-ivoire";

  return (
    <div className={`grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-end ${text}`}>
      <div>
        <p className={`text-xs font-bold tracking-[0.2em] uppercase ${light ? "text-terre" : "text-safran"}`}>Aulnay-sous-Bois</p>
        <h2 className="mt-3 font-display text-5xl font-extrabold tracking-[0.08em]">GAMAUS</h2>
        <a href={restaurant.mapsDirections} className={`mt-4 block text-lg leading-relaxed underline underline-offset-4 ${light ? "decoration-terre" : "decoration-safran"}`}>
          {address.street}
          <br />
          {address.postalCode} {address.city}
        </a>
        <a href={`tel:${restaurant.phoneTel}`} className={`mt-3 inline-block text-lg font-semibold ${light ? "text-terre" : "text-safran"}`}>
          {restaurant.phoneDisplay}
        </a>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={restaurant.mapsDirections} variant="safran">
            Itinéraire
          </Button>
          <Button href={`tel:${restaurant.phoneTel}`} variant="ghost" className={light ? "text-charbon" : "text-ivoire"}>
            Appeler
          </Button>
          <Button href="/commander" variant="terracotta">
            Commander
          </Button>
        </div>
      </div>
      <div className={`rounded-[1.6rem] p-5 ${card}`}>
        <OpeningHours detailed tone={light ? "light" : "dark"} />
        <p className={`mt-4 text-sm ${muted}`}>{address.street}, {address.postalCode} {address.city}</p>
      </div>
    </div>
  );
}
