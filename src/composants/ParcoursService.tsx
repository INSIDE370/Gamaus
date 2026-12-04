/** Choix du restaurant et saisie de l’adresse selon le mode de service. */
import { useState } from "react";
import { spots } from "../donnees/lieux";
import { useCart } from "../hooks/usePanier";

export function ServiceDetails({ encadre = true, maquette = false }: { encadre?: boolean; maquette?: boolean }) {
  const { fulfillment, restaurantId, setRestaurantId, adresse, setAdresse, devis } = useCart();
  const [geo, setGeo] = useState<"idle" | "chargement" | "refuse" | "erreur">("idle");
  const [geoMessage, setGeoMessage] = useState("");
  const spot = spots.find((item) => item.id === restaurantId) ?? spots[0];
  const delivery = fulfillment === "livraison";
  const campClasses = maquette ? "rounded-xl border border-ink/15 bg-paper-2" : "border-2 border-ink bg-paper";

  async function utiliserMaPosition() {
    // Le serveur transforme les coordonnées en adresse exploitable pour le devis.
    if (!navigator.geolocation) {
      setGeo("erreur");
      setGeoMessage("Ce téléphone ne donne pas la position.");
      return;
    }
    setGeo("chargement");
    setGeoMessage("");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const reponse = await fetch("/api/service/position", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ lat: position.coords.latitude, lon: position.coords.longitude }),
          });
          const corps = (await reponse.json()) as { ok?: boolean; adresse?: string; message?: string };
          if (!corps.ok || !corps.adresse) {
            setGeo("erreur");
            setGeoMessage(corps.message ?? "L'adresse n'a pas été trouvée.");
            return;
          }
          setAdresse(corps.adresse);
          setGeo("idle");
          setGeoMessage("");
        } catch {
          setGeo("erreur");
          setGeoMessage("L'adresse n'a pas pu être lue.");
        }
      },
      (erreur) => {
        if (erreur.code === erreur.PERMISSION_DENIED) {
          setGeo("refuse");
          setGeoMessage("Autorise la position dans le navigateur, ou saisis l'adresse.");
          return;
        }
        setGeo("erreur");
        setGeoMessage("La position n'a pas pu être lue.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  const champs = (
    <div className="space-y-4">
      <label className="block text-sm font-semibold">
        Restaurant
        <select
          value={spot?.id}
          onChange={(event) => setRestaurantId(event.target.value)}
          className={`mt-2 w-full px-4 py-3 ${campClasses}`}
        >
          {spots.map((item) => (
            <option key={item.id} value={item.id}>
              {item.city} — {item.street}
            </option>
          ))}
        </select>
      </label>
      {delivery ? (
        <div className="space-y-3">
          <label className="block text-sm font-semibold">
            Où livrer
            <input
              required
              minLength={8}
              autoComplete="street-address"
              placeholder="Rue, code postal, ville"
              value={adresse}
              onChange={(event) => setAdresse(event.target.value)}
              className={`mt-2 w-full px-4 py-3 ${campClasses}`}
            />
          </label>
          <button
            type="button"
            onClick={() => void utiliserMaPosition()}
            disabled={geo === "chargement"}
            className="btn ghost sm disabled:opacity-60"
          >
            {geo === "chargement" ? "Recherche de ta position…" : "Utiliser ma position"}
          </button>
          {geoMessage ? <p className="text-sm font-semibold text-fire">{geoMessage}</p> : null}
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-ink/70">
          Retrait à {spot?.city}, {spot?.street}.
        </p>
      )}
      {delivery && adresse.trim().length > 0 && adresse.trim().length < 8 ? (
        <p className="text-sm text-ink/70">Indique une adresse complète pour calculer les frais.</p>
      ) : null}
      {devis?.ok === false ? <p className="text-sm font-semibold text-fire">{devis.message}</p> : null}
      {devis?.applique && devis.ok ? (
        <p className="text-sm font-semibold text-leaf">Frais de course calculés selon la distance.</p>
      ) : null}
    </div>
  );

  if (!encadre) return champs;

  if (maquette) {
    return (
      <div className="space-y-3 rounded-3xl bg-white p-5 shadow-carte sm:p-6">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-fire" aria-hidden="true" />
          <h2 className="font-display text-2xl tracking-wide uppercase">{delivery ? "Adresse de livraison" : "Point de retrait"}</h2>
        </div>
        {champs}
      </div>
    );
  }

  return (
    <div className="space-y-3 border-4 border-ink bg-paper p-4 shadow-[8px_8px_0_#140d08] sm:p-5">
      <p className="eyebrow">
        {delivery ? "Adresse de livraison" : "Point de retrait"}
      </p>
      {champs}
    </div>
  );
}
