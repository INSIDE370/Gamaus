// Centralise le programme de fidélité et le compte du client connecté.
// Le téléphone mémorisé permet de retrouver le solde entre deux visites.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { programmeParDefaut, type ProgrammeFidelite, type RecompenseFidelite } from "../donnees/fidelite";

const TELEPHONE_KEY = "gamaus-fidelite-telephone";
const NEWSLETTER_KEY = "gamaus-newsletter";

export type MouvementClient = {
  id: string;
  le: string;
  delta: number;
  soldeAvant: number;
  soldeApres: number;
  motif: string;
  detail: string;
};

export type CompteClient = {
  telephone: string;
  points: number;
  nom: string;
  email: string;
  birthday: string;
  reviewClaimed: boolean;
  birthdayClaimedYear: number | null;
  mouvements: MouvementClient[];
};

type RecompensePublique = RecompenseFidelite & { produit?: string | null };

type LoyaltyContextValue = {
  programme: ProgrammeFidelite & { recompenses: RecompensePublique[] };
  compte: CompteClient | null;
  telephone: string;
  points: number;
  subscribed: boolean;
  newsletterDismissed: boolean;
  newsletterRequest: number;
  openNewsletter: () => void;
  dismissNewsletter: () => void;
  subscribe: (email: string) => void;
  activer: (telephone: string, nom?: string, birthday?: string) => Promise<string | null>;
  setBirthday: (value: string) => Promise<string | null>;
  claimReview: () => Promise<string | null>;
  claimBirthday: () => Promise<string | null>;
  birthdayReady: boolean;
  recharger: () => Promise<void>;
  utiliserRecompense: (recompenseId: string) => Promise<string | null>;
};

const LoyaltyContext = createContext<LoyaltyContextValue | null>(null);

function jourFrance(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function isBirthdayToday(birthday: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return false;
  return birthday.slice(5) === jourFrance().slice(5);
}

export function LoyaltyProvider({ children }: { children: ReactNode }) {
  const [programme, setProgramme] = useState<ProgrammeFidelite & { recompenses: RecompensePublique[] }>({
    ...programmeParDefaut,
    recompenses: programmeParDefaut.recompenses.map((item) => ({ ...item })),
  });
  const [compte, setCompte] = useState<CompteClient | null>(null);
  const [telephone, setTelephone] = useState("");
  const [newsletterDismissed, setNewsletterDismissed] = useState(false);
  const [newsletterRequest, setNewsletterRequest] = useState(0);
  const [memoireLue, setMemoireLue] = useState(false);

  const charger = useCallback(async (tel = telephone) => {
    const query = tel ? `?telephone=${encodeURIComponent(tel)}` : "";
    try {
      const reponse = await fetch(`/api/fidelite${query}`, { cache: "no-store" });
      const corps = (await reponse.json()) as {
        programme?: ProgrammeFidelite & { recompenses: RecompensePublique[] };
        compte?: CompteClient | null;
      };
      if (corps.programme) setProgramme(corps.programme);
      setCompte(corps.compte ?? null);
    } catch {
      return;
    }
  }, [telephone]);

  useEffect(() => {
    setTelephone(localStorage.getItem(TELEPHONE_KEY) ?? "");
    setNewsletterDismissed(localStorage.getItem(NEWSLETTER_KEY) === "dismissed");
    setMemoireLue(true);
  }, []);

  useEffect(() => {
    if (!memoireLue) return;
    void charger();
  }, [charger, memoireLue]);

  const poster = useCallback(async (corps: Record<string, unknown>) => {
    const reponse = await fetch("/api/fidelite", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corps),
    });
    const data = (await reponse.json()) as { compte?: CompteClient; message?: string; programme?: typeof programme };
    if (!reponse.ok) return data.message ?? "La fidélité n'a pas répondu.";
    if (data.programme) setProgramme(data.programme);
    if (data.compte) {
      // Le dernier compte activé devient le compte courant de ce navigateur.
      setCompte(data.compte);
      setTelephone(data.compte.telephone);
      localStorage.setItem(TELEPHONE_KEY, data.compte.telephone);
    }
    return null;
  }, []);

  const value = useMemo<LoyaltyContextValue>(() => {
    const year = Number(jourFrance().slice(0, 4));
    // Toutes les actions métier passent par le même point d'entrée côté serveur.
    return {
      programme,
      compte,
      telephone,
      points: compte?.points ?? 0,
      subscribed: Boolean(compte?.email),
      newsletterDismissed,
      newsletterRequest,
      openNewsletter: () => setNewsletterRequest((current) => current + 1),
      dismissNewsletter: () => {
        localStorage.setItem(NEWSLETTER_KEY, "dismissed");
        setNewsletterDismissed(true);
      },
      subscribe: (email) => {
        void poster({ action: "activer", telephone, email, nom: compte?.nom });
        localStorage.setItem(NEWSLETTER_KEY, "dismissed");
        setNewsletterDismissed(true);
      },
      activer: (tel, nom, birthday) => poster({ action: "activer", telephone: tel, nom, birthday }),
      setBirthday: (birthday) => poster({ action: "activer", telephone, birthday, nom: compte?.nom }),
      claimReview: () => poster({ action: "avis", telephone }),
      claimBirthday: () => poster({ action: "anniversaire", telephone }),
      birthdayReady: Boolean(compte?.birthday && isBirthdayToday(compte.birthday) && compte.birthdayClaimedYear !== year),
      recharger: () => charger(),
      utiliserRecompense: (recompenseId) => poster({ action: "recompense", telephone, recompenseId }),
    };
  }, [programme, compte, telephone, newsletterDismissed, newsletterRequest, poster, charger]);

  return <LoyaltyContext.Provider value={value}>{children}</LoyaltyContext.Provider>;
}

export function useLoyalty() {
  const context = useContext(LoyaltyContext);
  if (!context) throw new Error("useLoyalty doit être utilisé dans LoyaltyProvider");
  return context;
}
