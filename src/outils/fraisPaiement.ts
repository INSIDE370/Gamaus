export type ReglagesFraisPaiement = {
  actif: boolean;
  pourcent: number;
  fixe: number;
};

// Les frais combinent une part proportionnelle et une part fixe. Le calcul part
// toujours du total hors frais pour rester stable si la commande est recalculée.
export const fraisPaiementParDefaut: ReglagesFraisPaiement = {
  actif: true,
  pourcent: 1.5,
  fixe: 0.25,
};

export function lireFraisPaiement(brut: unknown): ReglagesFraisPaiement {
  const base = { ...fraisPaiementParDefaut };
  if (!brut || typeof brut !== "object") return base;
  const source = brut as Partial<ReglagesFraisPaiement>;
  if (typeof source.actif === "boolean") base.actif = source.actif;
  const pourcent = Number(source.pourcent);
  const fixe = Number(source.fixe);
  if (Number.isFinite(pourcent) && pourcent >= 0 && pourcent <= 10) base.pourcent = Math.round(pourcent * 100) / 100;
  if (Number.isFinite(fixe) && fixe >= 0 && fixe <= 5) base.fixe = Math.round(fixe * 100) / 100;
  return base;
}

export function calculerFraisPaiement(montant: number, reglages: ReglagesFraisPaiement = fraisPaiementParDefaut) {
  if (!reglages.actif || !Number.isFinite(montant) || montant <= 0) return 0;
  return Math.round((montant * (reglages.pourcent / 100) + reglages.fixe) * 100) / 100;
}

export function appliquerFraisPaiement<T extends { total: number; fraisPaiement?: number }>(commande: T, reglages: ReglagesFraisPaiement = fraisPaiementParDefaut) {
  const base = Math.round((commande.total - (commande.fraisPaiement ?? 0)) * 100) / 100;
  const frais = calculerFraisPaiement(base, reglages);
  return {
    ...commande,
    fraisPaiement: frais,
    total: Math.round((base + frais) * 100) / 100,
  };
}
