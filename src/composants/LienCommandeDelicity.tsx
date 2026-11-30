import type { ReactNode } from "react";
import { Button } from "./Bouton";
import { getSpot, spots } from "../donnees/lieux";
import { commandeDelicityDisponible, urlCommandeDelicity } from "../donnees/delicity";

type Variante = "primary" | "terracotta" | "fire" | "ghost" | "safran" | "sun" | "vert" | "leaf";

type Props = {
  restaurantId?: string;
  children?: ReactNode;
  className?: string;
  variant?: Variante;
  size?: "sm" | "md";
  /** Sans restaurantId : affiche un CTA par resto, ou un lien vers /restaurants#commander. */
  presentation?: "boutons" | "lien-choix";
};

const messageIndispo = "Commande en ligne bientôt disponible pour ce restaurant.";

export function LienCommandeDelicity({
  restaurantId,
  children = "Commander",
  className = "",
  variant = "primary",
  size = "md",
  presentation = "lien-choix",
}: Props) {
  if (!restaurantId) {
    if (presentation === "boutons") {
      return (
        <div className={`flex flex-wrap gap-3 ${className}`.trim()}>
          {spots.map((spot) => (
            <LienCommandeDelicity
              key={spot.id}
              restaurantId={spot.id}
              variant={variant}
              size={size}
            >
              Commander · {spot.city.split("-")[0] ?? spot.city}
            </LienCommandeDelicity>
          ))}
        </div>
      );
    }

    return (
      <Button href="/restaurants#commander" variant={variant} size={size} className={className}>
        {children}
      </Button>
    );
  }

  const spot = getSpot(restaurantId);
  const url = urlCommandeDelicity(restaurantId);
  const labelVille = spot?.city ?? "ce restaurant";

  if (!url || !commandeDelicityDisponible(restaurantId)) {
    return (
      <span className={`inline-flex flex-col gap-1 ${className}`.trim()}>
        <button
          type="button"
          disabled
          className={`btn ${variant === "sun" || variant === "safran" ? "sun" : variant === "ghost" ? "ghost" : ""} ${size === "sm" ? "sm" : ""} cursor-not-allowed opacity-50`}
          title={messageIndispo}
          aria-disabled="true"
        >
          {children}
        </button>
        <span className="max-w-[28ch] text-xs font-semibold text-ink/70">
          Commande Delicity bientôt dispo pour {labelVille}.
        </span>
      </span>
    );
  }

  return (
    <Button href={url} variant={variant} size={size} className={className}>
      {children}
    </Button>
  );
}
