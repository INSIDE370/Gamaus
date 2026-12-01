// Pilote l'ouverture de la fiche détaillée d'un plat.
// Le contexte évite de transmettre cet état à travers chaque page.
import { createContext, useContext, useState, type ReactNode } from "react";

type SheetContextValue = {
  productId: string | null;
  openProduct: (id: string) => void;
  closeProduct: () => void;
};

const SheetContext = createContext<SheetContextValue | null>(null);

export function ProductSheetProvider({ children }: { children: ReactNode }) {
  const [productId, setProductId] = useState<string | null>(null);

  return (
    <SheetContext.Provider
      value={{
        productId,
        openProduct: setProductId,
        closeProduct: () => setProductId(null),
      }}
    >
      {children}
    </SheetContext.Provider>
  );
}

export function useProductSheet() {
  const context = useContext(SheetContext);
  if (!context) throw new Error("useProductSheet doit être utilisé dans ProductSheetProvider");
  return context;
}
