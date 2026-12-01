// Règles et paliers du programme de fidélité.
// Les fonctions ci-dessous calculent les remises et les points affichés au client.
export const rewards = [
  { at: 50, name: "Dessert offert", detail: "Le tiramisu" },
  { at: 100, name: "Pastels offerts", detail: "Les pastels de la carte" },
  { at: 200, name: "Menu offert", detail: "Un menu GAMAUS" },
] as const;

export const pickupDiscountRate = 0.1;
export const onlinePaymentBonus = 10;
export const reviewBonus = 5;
export const birthdayBonus = 20;

export type RecompenseFidelite = {
  id: string;
  points: number;
  nom: string;
  detail: string;
  productId?: string;
  actif: boolean;
};

export type ProgrammeFidelite = {
  actif: boolean;
  pointsParEuro: number;
  bonusEnLigne: number;
  bonusAvis: number;
  bonusAnniversaire: number;
  minimumCommande: number;
  exclureFraisLivraison: boolean;
  expirationJours: number;
  recompenses: RecompenseFidelite[];
};

export const programmeParDefaut: ProgrammeFidelite = {
  actif: true,
  pointsParEuro: 1,
  bonusEnLigne: onlinePaymentBonus,
  bonusAvis: reviewBonus,
  bonusAnniversaire: birthdayBonus,
  minimumCommande: 0,
  exclureFraisLivraison: true,
  expirationJours: 0,
  recompenses: rewards.map((reward, index) => ({
    id: `palier-${index + 1}`,
    points: reward.at,
    nom: reward.name,
    detail: reward.detail,
    actif: true,
  })),
};

// La remise click & collect est appliquée avant le calcul des points.
export function orderTotals(subtotal: number, fulfillment: "livraison" | "emporter" | "surplace", rate = pickupDiscountRate) {
  const discount = fulfillment === "emporter" && rate > 0 ? Math.round(subtotal * rate * 100) / 100 : 0;
  const total = Math.round((subtotal - discount) * 100) / 100;
  return { discount, total, points: Math.floor(total) };
}

export function nextReward(points: number, recompenses: RecompenseFidelite[] = programmeParDefaut.recompenses) {
  return [...recompenses]
    .filter((reward) => reward.actif !== false)
    .sort((a, b) => a.points - b.points)
    .find((reward) => points < reward.points) ?? null;
}

export function pointsMessage(points: number, recompenses: RecompenseFidelite[] = programmeParDefaut.recompenses) {
  const next = nextReward(points, recompenses);
  if (!next) {
    return recompenses.length === 0 ? `Tu as ${points} points.` : `Tu as ${points} points. Tes récompenses sont débloquées.`;
  }
  const left = next.points - points;
  return `Tu as ${points} points. Plus que ${left} point${left > 1 ? "s" : ""} pour obtenir ta prochaine récompense !`;
}

export function pointsAttendus(
  totalPlats: number,
  fraisLivraison: number,
  programme: ProgrammeFidelite,
  paiementEnLigne: boolean,
) {
  if (!programme.actif) return 0;
  // Les frais de livraison peuvent être exclus de l'assiette de fidélité.
  const base = programme.exclureFraisLivraison ? totalPlats : totalPlats + fraisLivraison;
  if (base + 1e-9 < programme.minimumCommande) return 0;
  const gagnes = Math.max(0, Math.floor(base)) * programme.pointsParEuro;
  return gagnes + (paiementEnLigne ? programme.bonusEnLigne : 0);
}
