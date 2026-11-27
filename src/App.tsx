import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { Layout } from "./composants/Cadre";
import { CatalogueProvider } from "./hooks/useCarte";
import { CartProvider } from "./hooks/usePanier";
import { LoyaltyProvider } from "./hooks/useFidelite";
import { ProductSheetProvider } from "./hooks/useFichePlat";
import { CartPage } from "./pages/Panier";
import { ContactPage } from "./pages/Contact";
import { HomePage } from "./pages/Accueil";
import { LoyaltyPage } from "./pages/Fidelite";
import { OrderPage } from "./pages/Commande";
import { AdminPage } from "./pages/Admin";
import { KitchenPage } from "./pages/Cuisine";
import { InvoicePage } from "./pages/Facture";
import { PaymentCancelPage, PaymentSuccessPage } from "./pages/Paiement";
import { CookiesPage, MentionsPage, PrivacyPage } from "./pages/Mentions";
import { MenuPage } from "./pages/Carte";
import { ProductPage } from "./pages/Plat";
import { ReservePage } from "./pages/Reservation";
import { RestaurantPage, RestaurantsPage } from "./pages/Restaurants";
import { ReviewsPage } from "./pages/Avis";
import { StoryPage } from "./pages/Histoire";

function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <h1 className="font-display text-5xl font-extrabold">Cette page n'existe pas.</h1>
      <Link to="/" className="mt-6 inline-block font-semibold underline">
        Retour à GAMAUS
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <CatalogueProvider>
    <CartProvider>
      <LoyaltyProvider>
      <ProductSheetProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/carte" element={<MenuPage />} />
              <Route path="/carte/:id" element={<ProductPage />} />
              <Route path="/panier" element={<CartPage />} />
              <Route path="/commander" element={<OrderPage />} />
              <Route path="/paiement/succes" element={<PaymentSuccessPage />} />
              <Route path="/paiement/annulation" element={<PaymentCancelPage />} />
              <Route path="/facture/:cle" element={<InvoicePage />} />
              <Route path="/suivi/:cle" element={<InvoicePage />} />
              <Route path="/cuisine" element={<KitchenPage />} />
              <Route path="/fidelite" element={<LoyaltyPage />} />
              <Route path="/notre-histoire" element={<StoryPage />} />
              <Route path="/restaurants" element={<RestaurantsPage />} />
              <Route path="/restaurants/drancy/reserver" element={<ReservePage />} />
              <Route path="/restaurants/:id" element={<RestaurantPage />} />
              <Route path="/avis" element={<ReviewsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/mentions-legales" element={<MentionsPage />} />
              <Route path="/confidentialite" element={<PrivacyPage />} />
              <Route path="/cookies" element={<CookiesPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ProductSheetProvider>
      </LoyaltyProvider>
    </CartProvider>
    </CatalogueProvider>
  );
}
