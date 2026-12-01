// Contexte de session partagé par les pages d’administration et leurs contrôles d’accès.
import { createContext, useContext } from "react";

export type RoleAdmin = "owner" | "admin" | "manager" | "staff";

export type ProfilAdmin = {
  email: string;
  nom: string;
  role: RoleAdmin;
  restaurants: string[] | null;
  chiffres: boolean;
};

export const rolesAdmin: Record<RoleAdmin, string> = {
  owner: "Propriétaire",
  admin: "Administration",
  manager: "Responsable",
  staff: "Équipe",
};

export const SessionAdmin = createContext<ProfilAdmin | null>(null);

export function useSessionAdmin() {
  const profil = useContext(SessionAdmin);
  if (!profil) throw new Error("Session admin absente.");
  return profil;
}
