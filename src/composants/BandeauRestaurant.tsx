/** En-tête de la carte avec coordonnées, horaires et mode de commande. */
import { restaurant } from "../donnees/restaurant";
import { OpeningHours } from "./HorairesOuverture";
import { ServiceMode } from "./ModeService";

export function RestaurantBar({ title }: { title: string }) {
  const { address } = restaurant;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem] lg:items-end">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-terre uppercase">Restaurant · livraison · Aulnay-sous-Bois</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-[0.08em] sm:text-5xl">{title}</h1>
        <p className="mt-2 max-w-xl text-sm text-charbon/75 sm:text-base">
          Poulet braisé, yassa, thiéb et mafé. Tu choisis livraison ou click & collect, puis ta carte.
        </p>
        <div className="mt-4 flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <OpeningHours tone="light" />
          <a href={restaurant.mapsDirections} className="max-w-full text-sm font-semibold underline">
            {address.street}, {address.postalCode} {address.city}
          </a>
          <a href={`tel:${restaurant.phoneTel}`} className="text-sm font-semibold">
            {restaurant.phoneDisplay}
          </a>
        </div>
      </div>
      <ServiceMode />
    </div>
  );
}
