// Images de repli associées aux familles visuelles des plats.
// Une image propre au produit reste prioritaire lorsqu'elle existe.
import type { Visual } from "../modeles";

export const visualImages: Record<Visual, string> = {
  grill: "/images/poulet-braise.jpg",
  yassa: "/images/plats/yassa.jpg",
  thieb: "/images/plats/thieb.jpg",
  mafe: "/images/plats/mafe.jpg",
  plantain: "/images/alloco.jpg",
  pastel: "/images/pastel.jpg",
  wings: "/images/pilons.jpg",
  fries: "/images/frites.jpg",
  rice: "/images/riz-rouge.jpg",
  bucket: "/images/menu-partage.jpg",
  drink: "/images/drinks/verre.svg",
};

export function dishImage(item: { image?: string; visual: Visual }) {
  return item.image ?? visualImages[item.visual];
}
