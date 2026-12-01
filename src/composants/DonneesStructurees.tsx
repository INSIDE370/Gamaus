/** Données structurées du restaurant et de sa carte pour les moteurs de recherche. */
import { openingHours } from "../donnees/horairesOuverture";
import { useCatalogue } from "../hooks/useCarte";
import { restaurant } from "../donnees/restaurant";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function JsonLd() {
  const { produits: products, categories } = useCatalogue();
  const { address } = restaurant;
  const data = {
    "@context": "https://schema.org",
    "@type": ["Restaurant", "LocalBusiness"],
    name: restaurant.name,
    description: restaurant.promise,
    url: restaurant.url,
    telephone: restaurant.phoneTel,
    servesCuisine: "Cuisine africaine",
    address: {
      "@type": "PostalAddress",
      streetAddress: address.street,
      postalCode: address.postalCode,
      addressLocality: address.city,
      addressRegion: address.region,
      addressCountry: "FR",
    },
    openingHoursSpecification: openingHours
      .filter((entry) => entry.open && entry.close)
      .map((entry) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: days[entry.day],
        opens: entry.open,
        closes: entry.close,
      })),
    hasMenu: {
      "@type": "Menu",
      name: "Carte GAMAUS",
      hasMenuSection: categories
        .map((category) => ({
          "@type": "MenuSection",
          name: category.name,
          hasMenuItem: products
            .filter((product) => product.category === category.id)
            .map((product) => ({
              "@type": "MenuItem",
              name: product.name,
              description: product.description,
              offers:
                product.pricePickup != null && product.pricePickup !== product.price
                  ? [
                      { "@type": "Offer", price: product.price, priceCurrency: "EUR", name: "Livraison" },
                      { "@type": "Offer", price: product.pricePickup, priceCurrency: "EUR", name: "À emporter" },
                    ]
                  : {
                      "@type": "Offer",
                      price: product.price,
                      priceCurrency: "EUR",
                    },
            })),
        }))
        .filter((section) => section.hasMenuItem.length > 0),
    },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />;
}
