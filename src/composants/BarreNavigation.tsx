/** Navigation principale, avec menu mobile, accès au panier et suivi des commandes. */
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCart } from "../hooks/usePanier";
import { ClocheSuivi } from "./ClocheSuivi";
import { Logo } from "./Logo";

const links = [
  { to: "/", label: "Accueil" },
  { to: "/notre-histoire", label: "Notre histoire" },
  { to: "/carte", label: "La carte" },
  { to: "/restaurants", label: "Nos restaurants" },
  { to: "/avis", label: "Avis clients" },
  { to: "/fidelite", label: "Fidélité" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const { count } = useCart();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 w-full border-b-[3px] border-ink bg-paper text-ink">
        <div className="mx-auto flex h-[72px] w-full min-w-0 max-w-[1280px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 md:px-8">
          <Link to="/" aria-label="GAMAUS, accueil" className="shrink-0" onClick={() => setOpen(false)}>
            <span className="sm:hidden">
              <Logo compact />
            </span>
            <span className="hidden sm:inline">
              <Logo />
            </span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden min-w-0 items-center gap-7 lg:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className="relative text-[15px] font-semibold after:absolute after:right-0 after:bottom-[-4px] after:left-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-fire after:transition-transform after:duration-250 hover:after:scale-x-100"
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
            <ClocheSuivi tonClair={false} />
            <NavLink
              to="/panier"
              className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-ink bg-paper text-sm font-semibold sm:h-auto sm:w-auto sm:min-h-11 sm:px-3"
              aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6 sm:hidden" aria-hidden="true">
                <path d="M6 9.5h12v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-10z" fill="none" stroke="currentColor" strokeWidth="1.75" />
                <path d="M9 9.5V7a3 3 0 0 1 6 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">Panier</span>
              {count > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ink bg-fire px-1 text-[11px] text-paper sm:static sm:ml-1.5 sm:h-6 sm:min-w-6 sm:px-1.5 sm:text-xs">
                  {count}
                </span>
              ) : null}
            </NavLink>
            <Link to="/carte" className="btn sm shrink-0 px-3 sm:px-4">
              Commander
            </Link>
            <button
              type="button"
              className="grid h-[46px] w-[46px] shrink-0 place-content-center border-[3px] border-ink text-[22px] lg:hidden"
              aria-expanded={open}
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>
        {open ? (
          <nav
            aria-label="Navigation mobile"
            className="max-h-[calc(100dvh-72px)] overflow-y-auto border-b-4 border-ink bg-sun px-4 py-6 font-display text-[30px] uppercase lg:hidden"
          >
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className="block py-1" onClick={() => setOpen(false)}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        ) : null}
      </header>
      {/* Ce bloc réserve la hauteur de la barre fixe pour éviter de masquer le contenu. */}
      <div className="h-[72px]" aria-hidden="true" />
    </>
  );
}
