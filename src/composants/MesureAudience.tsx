/** Charge la mesure d’audience Plausible uniquement après consentement. */
import { useEffect } from "react";
import { lireConsentement, type ConsentementCookies } from "./BandeauCookies";

const DOMAINE = "gamaus.fr";

function chargerPlausible() {
  if (document.getElementById("plausible-script")) return;
  const script = document.createElement("script");
  script.id = "plausible-script";
  script.defer = true;
  script.dataset.domain = DOMAINE;
  script.src = "https://plausible.io/js/script.js";
  document.head.append(script);
}

export function MesureAudience() {
  useEffect(() => {
    function appliquer(consent: ConsentementCookies | null) {
      if (consent?.mesure) chargerPlausible();
    }
    appliquer(lireConsentement());
    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<ConsentementCookies>).detail;
      appliquer(detail);
    };
    window.addEventListener("gamaus:consent", onConsent);
    return () => window.removeEventListener("gamaus:consent", onConsent);
  }, []);

  return null;
}
