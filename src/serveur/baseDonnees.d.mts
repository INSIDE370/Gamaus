// Contrats TypeScript des dépôts persistants utilisés côté serveur.
export type DepotCommandes = {
  lire: (cle: string) => Promise<unknown>;
  ecrire: (cle: string, commande: unknown) => Promise<void>;
  lister: () => Promise<unknown[]>;
};

export type DepotUtilisateurs = {
  lire: () => Promise<unknown>;
  ecrire: (utilisateurs: unknown) => Promise<void>;
};

export type DepotReglages = {
  lireReglages: () => Promise<unknown>;
  ecrireReglages: (reglages: unknown) => Promise<void>;
};

export type DepotCarte = {
  lire: () => Promise<unknown>;
  ecrire: (corps: unknown) => Promise<void>;
};

export type DepotLieux = {
  lire: () => Promise<unknown>;
  ecrire: (corps: unknown) => Promise<void>;
};

export type DepotAvis = {
  lire: () => Promise<unknown>;
  ecrire: (corps: unknown) => Promise<void>;
};

export type DepotFidelite = {
  lire: () => Promise<unknown>;
  ecrire: (corps: unknown) => Promise<void>;
};

export type DepotReservations = {
  lire: () => Promise<{ etag: string; prises: Record<string, string[]> }>;
  ecrire: (etat: { prises: Record<string, string[]> }, seulementSi: string) => Promise<boolean>;
};

export function depotCommandes(fichier?: string, options?: { migrer?: boolean }): DepotCommandes;
export function depotUtilisateurs(fichier?: string, options?: { migrer?: boolean }): DepotUtilisateurs;
export function depotReglages(fichier?: string, options?: { migrer?: boolean }): DepotReglages;
export function depotCarte(fichier?: string, options?: { migrer?: boolean }): DepotCarte;
export function depotLieux(fichier?: string, options?: { migrer?: boolean }): DepotLieux;
export function depotAvis(fichier?: string, options?: { migrer?: boolean }): DepotAvis;
export function depotFidelite(fichier?: string, options?: { migrer?: boolean }): DepotFidelite;
export function depotReservations(fichier?: string, options?: { migrer?: boolean }): DepotReservations;
export function baseExiste(fichier?: string): boolean;
