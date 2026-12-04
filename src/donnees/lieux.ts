// Fiches des restaurants et horaires propres à chaque adresse.
// Les données publiées peuvent mettre à jour ces valeurs au démarrage.
import type { DayHours } from "./horairesOuverture";
import { openingHours } from "./horairesOuverture";
import { restaurant } from "./restaurant";

export function poserLieux(liste: Spot[]) {
  for (const recu of liste) {
    const index = spots.findIndex((spot) => spot.id === recu.id);
    if (index < 0 || !recu.street || !recu.phoneDisplay || !Array.isArray(recu.hours)) continue;
    spots[index] = { ...spots[index], ...recu, id: spots[index].id, city: spots[index].city };
  }
  // Aulnay reste la fiche historique utilisée par les données globales.
  const aulnay = spots.find((spot) => spot.id === "aulnay-sous-bois");
  if (!aulnay) return;
  restaurant.phoneDisplay = aulnay.phoneDisplay;
  restaurant.phoneTel = aulnay.phoneTel;
  restaurant.address.street = aulnay.street;
  restaurant.address.postalCode = aulnay.postalCode;
  restaurant.mapsDirections = aulnay.mapsDirections;
  restaurant.mapsPlace = aulnay.mapsPlace;
  const google = restaurant.ratings.find((note) => note.source === "Google");
  if (google) google.href = aulnay.reviewsHref;
  openingHours.splice(0, openingHours.length, ...aulnay.hours.map((jour) => ({ ...jour })));
}

export type Spot = {
  id: string;
  city: string;
  street: string;
  postalCode: string;
  phoneDisplay: string;
  phoneTel: string;
  hours: DayHours[];
  mapsDirections: string;
  mapsPlace: string;
  mapsEmbed: string;
  deliveryHref: string;
  pickupHref?: string;
  reviewsHref: string;
  image: string;
  imageAlt: string;
};

const drancyHours: DayHours[] = [
  { day: 1, label: "Lundi", open: "11:00", close: "23:00" },
  { day: 2, label: "Mardi", open: "11:00", close: "23:00" },
  { day: 3, label: "Mercredi", open: "11:00", close: "23:00" },
  { day: 4, label: "Jeudi", open: "11:00", close: "23:00" },
  { day: 5, label: "Vendredi", open: "11:00", close: "23:00" },
  { day: 6, label: "Samedi", open: "11:00", close: "23:00" },
  { day: 0, label: "Dimanche", closed: true },
];

export const spots: Spot[] = [
  {
    id: "aulnay-sous-bois",
    city: "Aulnay-sous-Bois",
    street: restaurant.address.street,
    postalCode: restaurant.address.postalCode,
    phoneDisplay: restaurant.phoneDisplay,
    phoneTel: restaurant.phoneTel,
    hours: openingHours,
    mapsDirections: restaurant.mapsDirections,
    mapsPlace: restaurant.mapsPlace,
    mapsEmbed:
      "https://maps.google.com/maps?q=GAMAUS%2019%20Avenue%20Anatole%20France%2093600%20Aulnay-sous-Bois&z=16&output=embed",
    deliveryHref: restaurant.order.delivery.href,
    pickupHref: restaurant.order.pickup.href,
    reviewsHref: restaurant.ratings.find((note) => note.source === "Google")?.href ?? restaurant.mapsPlace,
    image: "/images/salle/facade-aulnay.jpg",
    imageAlt: "Devanture GAMAUS à Aulnay-sous-Bois, poulet braisé au charbon de bois",
  },
  {
    id: "drancy",
    city: "Drancy",
    street: "40 Avenue Henri Barbusse",
    postalCode: "93700",
    phoneDisplay: "09 86 71 78 59",
    phoneTel: "+33986717859",
    hours: drancyHours,
    mapsDirections:
      "https://www.google.com/maps/dir/?api=1&destination=40%20Avenue%20Henri%20Barbusse%2093700%20Drancy",
    mapsPlace:
      "https://www.google.com/maps/search/?api=1&query=GAMAUS%2040%20Avenue%20Henri%20Barbusse%2093700%20Drancy",
    mapsEmbed:
      "https://maps.google.com/maps?q=GAMAUS%2040%20Avenue%20Henri%20Barbusse%2093700%20Drancy&z=16&output=embed",
    deliveryHref: "https://www.ubereats.com/fr/store/gamaus-drancy/y8Zyzle_Uk-vqexqawaRDQ",
    reviewsHref:
      "https://www.google.com/maps/place/Gamaus+Drancy/@48.9163987,2.4446029,17z/data=!4m8!3m7!1s0x47e66d987c32651b:0x6605e06d368168ea!8m2!3d48.9163987!4d2.4446029!9m1!1b1!16s%2Fg%2F11mdvgb02k",
    image: "/images/salle/facade-drancy.jpg",
    imageAlt: "Devanture GAMAUS à Drancy, poulet braisé au charbon de bois",
  },
];

export function getSpot(id: string) {
  return spots.find((spot) => spot.id === id);
}

// Le service sur place n'existe qu'à Aulnay-sous-Bois. Drancy ne propose que la livraison et le click & collect.
export function accepteSurPlace(id: string) {
  return id === "aulnay-sous-bois";
}
