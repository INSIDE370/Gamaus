/** Raccourci mobile fixe vers la validation du panier. */
import { useLocation } from "react-router-dom";
import { useCart } from "../hooks/usePanier";
import { useProductSheet } from "../hooks/useFichePlat";
import { formatPrice } from "../outils/prix";
import { Button } from "./Bouton";

export function MobileOrderBar() {
  const { pathname } = useLocation();
  const { productId } = useProductSheet();
  const { count, subtotal } = useCart();
  if (count === 0 || pathname === "/commander" || pathname === "/cuisine" || productId) return null;

  return (
    <div className="no-print fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] md:hidden">
      <Button href={count > 0 ? "/commander" : "/carte"} variant="safran" className="w-full justify-center">
        {count > 0 ? `Commander · ${formatPrice(subtotal)}` : "Voir la carte"}
      </Button>
    </div>
  );
}
