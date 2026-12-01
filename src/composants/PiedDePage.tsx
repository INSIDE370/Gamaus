/** Pied de page regroupant restaurants, navigation, réseaux et liens légaux. */
import { Link } from "react-router-dom";
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { useLoyalty } from "../hooks/useFidelite";
import { resumeHoraires } from "../outils/horaires";

const year = new Date().getFullYear();

const titre = "mb-3.5 text-xs font-extrabold tracking-[0.2em] text-sun uppercase";
const lien = "transition hover:text-sun";

export function Footer({ padForBar: _padForBar = false }: { padForBar?: boolean }) {
  const { openNewsletter } = useLoyalty();

  return (
    <>
      <div className="wax" aria-hidden="true" />
      <footer className="footer-site max-sm:pb-24!">
        <div className="mx-auto w-full max-w-[1312px] px-4">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div>
              <p className="font-display text-[42px] leading-[0.95] uppercase">
                Les saveurs
                <br />
                de <em className="text-fire not-italic">l'Afrique.</em>
              </p>
            </div>

            <div>
              {spots.map((spot, index) => (
                <div key={spot.id} className={index > 0 ? "mt-6" : ""}>
                  <h2 className={titre}>
                    <Link to={`/restaurants/${spot.id}`} className={lien}>
                      {spot.city}
                    </Link>
                  </h2>
                  <ul className="grid gap-2 text-[15px]">
                    <li>{spot.street}</li>
                    <li>
                      {spot.postalCode} {spot.city}
                    </li>
                    <li>{resumeHoraires(spot.hours)}</li>
                  </ul>
                </div>
              ))}
            </div>

            <nav aria-label="Pied de page">
              <h2 className={titre}>Navigation</h2>
              <ul className="grid gap-2 text-[15px]">
                <li>
                  <Link to="/" className={lien}>
                    Accueil
                  </Link>
                </li>
                <li>
                  <Link to="/restaurants" className={lien}>
                    Nos restaurants
                  </Link>
                </li>
                <li>
                  <Link to="/carte" className={lien}>
                    Commander
                  </Link>
                </li>
                <li>
                  <Link to="/fidelite" className={lien}>
                    Fidélité
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className={lien}>
                    Contact
                  </Link>
                </li>
                <li>
                  <button type="button" className={`cursor-pointer text-left ${lien}`} onClick={openNewsletter}>
                    Newsletter
                  </button>
                </li>
              </ul>
            </nav>

            <div>
              <h2 className={titre}>Réseaux</h2>
              {restaurant.socials.length > 0 ? (
                <ul className="grid gap-2 text-[15px]">
                  {restaurant.socials.map((social) => (
                    <li key={social.name}>
                      <a href={social.href} target="_blank" rel="noopener noreferrer" className={lien}>
                        {social.name} ↗
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="footer-mega" aria-hidden="true">
            GAMAUS
          </div>

          <div className="mt-[18px] flex flex-wrap justify-between gap-3 border-t border-paper/20 pt-[18px] text-[13px] text-paper/60">
            <span>© {year} GAMAUS</span>
            <span className="flex flex-wrap gap-x-2">
              <Link to="/mentions-legales" className={lien}>
                Mentions légales
              </Link>
              ·
              <Link to="/confidentialite" className={lien}>
                Confidentialité
              </Link>
              ·
              <Link to="/cookies" className={lien}>
                Cookies
              </Link>
              ·
              <Link to="/conditions-generales" className={lien}>
                CGV
              </Link>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
