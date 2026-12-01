// Fiche d’un plat : résout le produit depuis l’URL et affiche son détail commandable.
import { Link, useParams } from "react-router-dom";
import { ProductDetail } from "../composants/ModalePlat";
import { getProduct } from "../donnees/plats";
import { usePageMeta } from "../outils/referencement";

export function ProductPage() {
  const { id = "" } = useParams();
  const product = getProduct(id);

  usePageMeta(
    product ? `${product.name} | GAMAUS Aulnay-sous-Bois` : "Plat introuvable | GAMAUS",
    product
      ? `${product.name} chez GAMAUS, restaurant africain à Aulnay-sous-Bois. ${product.description}`
      : "Ce plat n'est pas sur la carte GAMAUS.",
    product ? `/carte/${product.id}` : "/carte",
  );

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <h1 className="font-display text-5xl font-extrabold">Ce plat n'est plus à la carte.</h1>
        <Link to="/carte" className="mt-6 inline-block font-semibold underline">
          Retour à la carte
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-8">
      <Link to="/carte" className="text-sm font-semibold underline">
        Retour à la carte
      </Link>
      <div className="mt-6">
        <ProductDetail product={product} heading="h1" />
      </div>
    </div>
  );
}
