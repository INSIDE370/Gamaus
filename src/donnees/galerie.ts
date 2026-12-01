// Sélection de plats mise en avant dans la galerie du restaurant.
// Chaque entrée s'appuie sur une famille visuelle du catalogue.
import type { Visual } from "../modeles";

export type GalleryItem = {
  id: string;
  title: string;
  caption: string;
  visual: Visual;
  image?: string;
};

export const gallery: GalleryItem[] = [
  {
    id: "braise",
    title: "Le braisé",
    caption: "Poulet grillé à la flamme, peau dorée, chair juteuse.",
    visual: "grill",
  },
  {
    id: "yassa",
    title: "Le yassa",
    caption: "Oignons, olives, riz basmati et cuisse braisée.",
    visual: "yassa",
  },
  {
    id: "thieb",
    title: "Le thiéb",
    caption: "Riz rouge, légumes et épices.",
    visual: "thieb",
  },
  {
    id: "alloco",
    title: "L'alloco",
    caption: "Banane plantain dorée, fondante.",
    visual: "plantain",
  },
  {
    id: "mafe",
    title: "Le mafé",
    caption: "Sauce crémeuse aux arachides, bœuf mijoté.",
    visual: "mafe",
  },
  {
    id: "pastels",
    title: "Les pastels",
    caption: "Croustillants, à partager dès l'arrivée.",
    visual: "pastel",
  },
];
