// Décrit les rubriques administratives et applique les restrictions liées au rôle de l’équipe.
import type { ReactNode } from "react";
import { useSessionAdmin } from "./session";

export const rubriquesAdmin = [
  { chemin: "produits", titre: "Produits et menu", texte: "La carte est publiée avec le site. Elle ne se modifie pas encore depuis ici, et aucun prix n'est saisi dans cet écran." },
  { chemin: "categories", titre: "Catégories", texte: "Les catégories de la carte sont dans le site. Cette rubrique ne les classe pas encore." },
  { chemin: "restaurants", titre: "Restaurants", texte: "Aulnay-sous-Bois et Drancy sont déjà publiés, avec leurs horaires. Cette rubrique ne modifie ni l'adresse, ni le téléphone, ni les heures." },
  { chemin: "clients", titre: "Clients", texte: "Il n'y a pas de comptes clients. Les numéros qui apparaissent sur les commandes restent dans la liste des commandes. Ce ne sont pas des inscrits." },
  { chemin: "paiements", titre: "Paiements", texte: "Une commande est payée seulement après confirmation Stripe. Il n'y a pas de liste de transactions séparée, ni de remboursement enregistré." },
  { chemin: "fidelite", titre: "Fidélité", texte: "Programme, récompenses et soldes clients gérés côté serveur." },
  { chemin: "promotions", titre: "Promotions", texte: "Le −10 % du click & collect est une règle du site. Il n'y a pas de code promo à créer ici." },
  { chemin: "livraison", titre: "Livraison et click & collect", texte: "Les frais de course ne sont pas ajoutés, et aucune zone n'est enregistrée. La livraison se paie au tarif des plats, en ligne ou en espèces." },
  { chemin: "statistiques", titre: "Statistiques", texte: "Les chiffres disponibles sont ceux de la vue d'ensemble, calculés sur les commandes enregistrées." },
  { chemin: "avis", titre: "Avis clients", texte: "Les avis laissés sur le site attendent une lecture. Seuls les avis publiés paraissent sur le site." },
  { chemin: "notifications", titre: "Notifications", texte: "Les commandes s'annoncent dans l'administration et à l'écran cuisine." },
  { chemin: "parametres", titre: "Paramètres", texte: "La réservation de créneau et les alertes de l'appareil se règlent ici." },
  { chemin: "utilisateurs", titre: "Utilisateurs et rôles", texte: "Les comptes de l'équipe se créent, se modifient et se retirent ici." },
  { chemin: "journal", titre: "Journal d'activité", texte: "Les changements de statut faits ici sont notés sur chaque commande. Il n'y a pas encore de journal global." },
];

export function RubriqueAdmin({ chemin }: { chemin: string }) {
  const profil = useSessionAdmin();
  const rubrique = rubriquesAdmin.find((item) => item.chemin === chemin);
  if (profil.role === "staff") {
    return (
      <div>
        <h1 className="font-display text-4xl font-extrabold">Rubrique fermée</h1>
        <p className="mt-3 max-w-xl text-lg">Cette rubrique n'est pas ouverte pour l'équipe. Les commandes restent disponibles.</p>
      </div>
    );
  }
  if (!rubrique) return null;
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide text-terre">Rien à modifier ici</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold">{rubrique.titre}</h1>
      <p className="mt-4 max-w-2xl text-lg">{rubrique.texte}</p>
    </div>
  );
}

export function AccesRubrique({ children }: { children: ReactNode }) {
  const profil = useSessionAdmin();
  if (profil.role === "staff") {
    return (
      <div>
        <h1 className="font-display text-4xl font-extrabold">Rubrique fermée</h1>
        <p className="mt-3 max-w-xl text-lg">Cette rubrique n'est pas ouverte pour l'équipe. Les commandes restent disponibles.</p>
      </div>
    );
  }
  return children;
}
