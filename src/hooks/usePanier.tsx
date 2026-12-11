// Gère le panier, le mode de service et le restaurant choisis par le client.
// Les préférences sont conservées dans le navigateur entre deux visites.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getProduct } from "../donnees/plats";
import { accepteSurPlace, spots } from "../donnees/lieux";
import type { CartLine, SelectedOption } from "../modeles";
import { prixUnitaire as unitPrice } from "../outils/calculCommande";
import { calculerFraisPaiement, fraisPaiementParDefaut, type ReglagesFraisPaiement } from "../outils/fraisPaiement";

export { unitPrice };

const STORAGE_KEY = "gamaus-cart";
const SERVICE_KEY = "gamaus-service";
const RESTAURANT_KEY = "gamaus-restaurant";
const ADRESSE_KEY = "gamaus-adresse";
const RECOMPENSE_KEY = "gamaus-recompense";

export type Fulfillment = "livraison" | "emporter" | "surplace";

export type DevisLivraison = {
  ok: boolean;
  applique: boolean;
  frais: number;
  message: string;
};

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  fulfillment: Fulfillment;
  setFulfillment: (mode: Fulfillment) => void;
  restaurantId: string;
  setRestaurantId: (id: string) => void;
  adresse: string;
  setAdresse: (valeur: string) => void;
  devis: DevisLivraison | null;
  recompenseId: string | null;
  setRecompenseId: (id: string | null) => void;
  addItem: (productId: string, quantity: number, options: SelectedOption[], note?: string) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clear: () => void;
  notice: string;
  remiseCollect: number;
  paiementEnLigne: ReglagesFraisPaiement;
  fraisPaiementCarte: (montant: number) => number;
};

const CartContext = createContext<CartContextValue | null>(null);

function lineKey(productId: string, options: SelectedOption[], note = "") {
  // L'ordre des options ne doit pas créer deux lignes pour le même plat.
  // Deux instructions différentes donnent deux lignes distinctes.
  const normalized = [...options].sort((left, right) => left.groupId.localeCompare(right.groupId));
  return `${productId}::${normalized.map((option) => `${option.groupId}:${option.choiceId}`).join("|")}::${note}`;
}

function readStoredLines(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    if (!Array.isArray(parsed)) return [];
    // On ignore les anciennes lignes dont le produit n'existe plus.
    return parsed.filter((line) => line.productId && line.quantity > 0 && getProduct(line.productId));
  } catch {
    return [];
  }
}

function readService(): Fulfillment {
  const stored = localStorage.getItem(SERVICE_KEY);
  if (stored === "emporter" || stored === "surplace") return stored;
  return "livraison";
}

function readRestaurant() {
  const stored = localStorage.getItem(RESTAURANT_KEY) ?? "";
  return spots.some((spot) => spot.id === stored) ? stored : spots[0]?.id ?? "";
}

function readAdresse() {
  return localStorage.getItem(ADRESSE_KEY) ?? "";
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Le premier affichage est vide, identique au HTML pré-rendu. La mémoire du navigateur est lue ensuite.
  const [pret, setPret] = useState(false);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [restaurantId, setRestaurantId] = useState(spots[0]?.id ?? "");
  const [modeChoisi, setFulfillment] = useState<Fulfillment>("livraison");
  const fulfillment: Fulfillment = modeChoisi === "surplace" && !accepteSurPlace(restaurantId) ? "livraison" : modeChoisi;
  const [adresse, setAdresse] = useState("");
  const [devis, setDevis] = useState<DevisLivraison | null>(null);
  const [recompenseId, setRecompenseIdState] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [remiseCollect, setRemiseCollect] = useState(0.1);
  const [paiementEnLigne, setPaiementEnLigne] = useState<ReglagesFraisPaiement>(fraisPaiementParDefaut);

  function setRecompenseId(id: string | null) {
    setRecompenseIdState(id);
    if (id) localStorage.setItem(RECOMPENSE_KEY, id);
    else localStorage.removeItem(RECOMPENSE_KEY);
  }

  useEffect(() => {
    setLines(readStoredLines());
    setRestaurantId(readRestaurant());
    setFulfillment(readService());
    setAdresse(readAdresse());
    setRecompenseIdState(localStorage.getItem(RECOMPENSE_KEY));
    setPret(true);
  }, []);

  useEffect(() => {
    const controleur = new AbortController();
    void fetch("/api/service", { signal: controleur.signal })
      .then((reponse) => reponse.json())
      .then((corps: { promotion?: { actif?: boolean; pourcent?: number }; paiementEnLigne?: ReglagesFraisPaiement }) => {
        const pourcent = Number(corps.promotion?.pourcent);
        if (corps.promotion?.actif !== true) setRemiseCollect(0);
        else if (Number.isInteger(pourcent) && pourcent >= 0 && pourcent <= 50) setRemiseCollect(pourcent / 100);
        if (corps.paiementEnLigne) {
          setPaiementEnLigne({
            actif: corps.paiementEnLigne.actif !== false,
            pourcent: Number(corps.paiementEnLigne.pourcent) || fraisPaiementParDefaut.pourcent,
            fixe: Number(corps.paiementEnLigne.fixe) || fraisPaiementParDefaut.fixe,
          });
        }
      })
      .catch(() => undefined);
    return () => controleur.abort();
  }, []);

  useEffect(() => {
    if (!pret) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines, pret]);

  useEffect(() => {
    if (!pret) return;
    localStorage.setItem(SERVICE_KEY, modeChoisi);
  }, [modeChoisi, pret]);

  useEffect(() => {
    if (!pret || !restaurantId) return;
    localStorage.setItem(RESTAURANT_KEY, restaurantId);
  }, [restaurantId, pret]);

  useEffect(() => {
    if (!pret) return;
    localStorage.setItem(ADRESSE_KEY, adresse);
  }, [adresse, pret]);

  useEffect(() => {
    if (fulfillment !== "livraison" || adresse.trim().length < 8 || !restaurantId) {
      setDevis(null);
      return;
    }
    // Le devis est redemandé dès que l'adresse ou le restaurant change.
    const controleur = new AbortController();
    void fetch("/api/service/devis", {
      method: "POST",
      signal: controleur.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ restaurantId, adresse, fulfillment }),
    })
      .then((reponse) => reponse.json())
      .then((corps: DevisLivraison) => setDevis(corps))
      .catch(() => undefined);
    return () => controleur.abort();
  }, [fulfillment, adresse, restaurantId]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 2400);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((total, line) => total + line.quantity, 0);
    const subtotal = lines.reduce(
      (total, line) => total + unitPrice(line.productId, line.options, fulfillment) * line.quantity,
      0,
    );

    return {
      lines,
      count,
      subtotal,
      fulfillment,
      setFulfillment,
      restaurantId,
      setRestaurantId,
      adresse,
      setAdresse,
      devis,
      recompenseId,
      setRecompenseId,
      notice,
      remiseCollect,
      paiementEnLigne,
      fraisPaiementCarte: (montant) => calculerFraisPaiement(montant, paiementEnLigne),
      addItem: (productId, quantity, options, note) => {
        const texte = note?.trim().replace(/\s+/g, " ").slice(0, 200) ?? "";
        const key = lineKey(productId, options, texte);
        setLines((current) => {
          const existing = current.find((line) => line.lineId === key);
          if (existing) {
            return current.map((line) =>
              line.lineId === key ? { ...line, quantity: line.quantity + quantity } : line,
            );
          }
          return [...current, { lineId: key, productId, quantity, options, ...(texte ? { note: texte } : {}) }];
        });
        setNotice("Ajouté au panier");
      },
      setQuantity: (lineId, quantity) => {
        setLines((current) =>
          quantity <= 0
            ? current.filter((line) => line.lineId !== lineId)
            : current.map((line) => (line.lineId === lineId ? { ...line, quantity } : line)),
        );
      },
      removeItem: (lineId) => setLines((current) => current.filter((line) => line.lineId !== lineId)),
      clear: () => {
        setLines([]);
        setRecompenseId(null);
      },
    };
  }, [lines, notice, fulfillment, remiseCollect, paiementEnLigne, restaurantId, adresse, devis, recompenseId]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé dans CartProvider");
  return context;
}
