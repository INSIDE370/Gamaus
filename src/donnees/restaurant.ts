// Coordonnées, liens et informations pratiques du restaurant.
// Cette fiche sert de référence commune aux pages publiques.
export const restaurant = {
  name: "GAMAUS",
  tagline: "Les saveurs de l'Afrique.",
  headline: "Les saveurs de l'Afrique, réinventées.",
  promise: "Une cuisine africaine généreuse, authentique et contemporaine.",
  story:
    "GAMAUS célèbre les saveurs et les cultures africaines à travers une cuisine généreuse, moderne et accessible.",
  positioning:
    "Poulet braisé au charbon de bois et plats africains, du Maroc au Sénégal.",
  url: "https://gamaus.fr/",
  phoneDisplay: "01 43 30 55 94",
  phoneTel: "+33143305594",
  email: "",
  address: {
    street: "19 Avenue Anatole France",
    postalCode: "93600",
    city: "Aulnay-sous-Bois",
    region: "Seine-Saint-Denis",
    country: "France",
  },
  mapsDirections:
    "https://www.google.com/maps/dir/?api=1&destination=19%20Avenue%20Anatole%20France%2093600%20Aulnay-sous-Bois",
  mapsPlace:
    "https://www.google.com/maps/search/?api=1&query=GAMAUS%2019%20Avenue%20Anatole%20France%2093600%20Aulnay-sous-Bois",
  order: {
    delivery: {
      label: "Uber Eats",
      href: "https://www.ubereats.com/fr/store/gamaus-aulnay-sous-bois/VXQtOUpvQ2C5fKdr4nc6Jw",
    },
    pickup: {
      label: "Click & collect",
      href: "https://gamaus.fr/",
    },
  },
  ratings: [
    { source: "Google", score: "4,5/5", href: "https://www.google.com/maps/place/Gamaus+Aulnay+sous+bois/@48.9337354,2.4935447,17z/data=!4m8!3m7!1s0x47e6154a07ed2a9b:0xf00b6eec10932326!8m2!3d48.9337354!4d2.4935447!9m1!1b1!16s%2Fg%2F11ltqrwds9" },
    {
      source: "Uber Eats",
      score: "4,4/5",
      detail: "470+ notes",
      href: "https://www.ubereats.com/fr/store/gamaus-aulnay-sous-bois/VXQtOUpvQ2C5fKdr4nc6Jw",
    },
  ],
  practical: ["Halal", "Sur place", "À emporter", "Livraison"],
  socials: [
    { name: "Instagram", href: "https://www.instagram.com/gamausfrance" },
    { name: "TikTok", href: "https://www.tiktok.com/@gamausfrance" },
  ],
  priceNote:
    "Livraison, à emporter et sur place. Le sur place a le même tarif que l'à emporter. La remise, s'il y en a une, est réservée au click & collect.",
};
