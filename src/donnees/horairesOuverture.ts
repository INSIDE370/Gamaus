// Horaires d'ouverture par défaut du restaurant d'Aulnay.
// Ils sont remplacés si une fiche plus récente est publiée.
export type DayHours = {
  day: number;
  label: string;
  open?: string;
  close?: string;
  closed?: boolean;
};

export const openingHours: DayHours[] = [
  { day: 1, label: "Lundi", open: "11:15", close: "22:10" },
  { day: 2, label: "Mardi", open: "11:15", close: "22:10" },
  { day: 3, label: "Mercredi", open: "11:15", close: "22:10" },
  { day: 4, label: "Jeudi", open: "11:15", close: "22:10" },
  { day: 5, label: "Vendredi", open: "11:15", close: "22:10" },
  { day: 6, label: "Samedi", open: "11:15", close: "22:10" },
  { day: 0, label: "Dimanche", closed: true },
];
