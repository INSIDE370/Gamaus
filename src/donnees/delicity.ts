/**
 * URLs publiques de commande Delicity, une par restaurant GAMAUS.
 * Ne jamais y mettre l’espace marchand (merchant.delicity.com).
 * Laisser une chaîne vide tant que l’URL client n’est pas connue :
 * le bouton Commander se désactive alors pour ce restaurant uniquement.
 */
export const urlsCommandeDelicity: Readonly<Record<"aulnay-sous-bois" | "drancy", string>> = {
  "aulnay-sous-bois": "",
  drancy: "",
};

const MARCHAND = "merchant.delicity.com";

export function urlCommandeDelicity(restaurantId: string): string | null {
  if (!(restaurantId in urlsCommandeDelicity)) return null;
  const brut = urlsCommandeDelicity[restaurantId as keyof typeof urlsCommandeDelicity].trim();
  if (!brut) return null;
  if (brut.includes(MARCHAND)) return null;
  try {
    const url = new URL(brut);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.href;
  } catch {
    return null;
  }
}

export function commandeDelicityDisponible(restaurantId: string) {
  return urlCommandeDelicity(restaurantId) !== null;
}
