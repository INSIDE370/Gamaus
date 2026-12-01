/** Cadre commun des pages : navigation, contenu, pied de page et éléments globaux. */
import { useEffect, type ReactNode } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useCart } from "../hooks/usePanier";
import { Footer } from "./PiedDePage";
import { NewsletterPopup } from "./FenetreNewsletter";
import { MobileOrderBar } from "./BarreCommande";
import { Navbar } from "./BarreNavigation";
import { ProductModal } from "./ModalePlat";
import { BandeauCookies } from "./BandeauCookies";
import { MesureAudience } from "./MesureAudience";

export function Layout({ children }: { children?: ReactNode }) {
  const { pathname, hash } = useLocation();
  const { notice, count } = useCart();
  // Les écrans opérationnels restent sobres et n’affichent pas les sollicitations marketing.
  const cuisine = pathname === "/cuisine" || pathname.startsWith("/facture") || pathname.startsWith("/suivi") || pathname.startsWith("/paiement");
  const showBar = count > 0 && pathname !== "/commander" && !cuisine;
  const waveFooter = pathname === "/" || pathname === "/contact";

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    const nodes = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:border-3 focus:border-ink focus:bg-sun focus:px-4 focus:py-2">
        Aller au contenu
      </a>
      <Navbar />
      <main key={pathname} id="contenu" className={`page-in max-w-full overflow-x-clip ${showBar && !waveFooter ? "pb-24 md:pb-0" : ""}`}>
        {children ?? <Outlet />}
      </main>
      <Footer padForBar={showBar && waveFooter} />
      <MobileOrderBar />
      <ProductModal />
      {cuisine ? null : <NewsletterPopup />}
      {cuisine ? null : <BandeauCookies />}
      {cuisine ? null : <MesureAudience />}
      {notice ? (
        <div role="status" className={`fixed left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 border-[3px] border-ink bg-ink px-4 py-3 text-sm text-paper shadow-[5px_5px_0_var(--color-fire)] ${showBar ? "bottom-24 md:bottom-6" : "bottom-6"}`}>
          <span>{notice}</span>
          <Link to="/panier" className="font-semibold text-sun">
            Voir
          </Link>
        </div>
      ) : null}
    </>
  );
}
