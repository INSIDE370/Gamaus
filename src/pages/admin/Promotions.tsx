// Réglage des promotions : pilote la remise automatique du click & collect.
import { useEffect, useState, type FormEvent } from "react";
import { spots } from "../../donnees/lieux";

type Reglages = {
  livraison: { mode: string; zones: unknown[] };
  distance: { paliers: unknown[] };
  creneaux: { actif: boolean; capacite: number; pasMinutes: number; fermes: string[] };
  promotion: { actif: boolean; pourcent: number };
  message?: string;
};

const vide: Reglages = {
  livraison: { mode: "aucun", zones: [] },
  distance: { paliers: [] },
  creneaux: { actif: true, capacite: 4, pasMinutes: 15, fermes: [] },
  promotion: { actif: true, pourcent: 10 },
};

export function PromotionsAdmin() {
  const [reglages, setReglages] = useState<Reglages>(vide);
  const [pourcent, setPourcent] = useState("10");
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    void fetch("/api/admin/reglages", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: Reglages) => {
        const promotion = corps.promotion ?? vide.promotion;
        setReglages({ ...vide, ...corps, promotion });
        setPourcent(String(promotion.pourcent));
      })
      .catch(() => setMessage("La promotion n'a pas pu être lue."));
  }, []);

  async function enregistrer(event: FormEvent) {
    event.preventDefault();
    // Le pourcentage validé est intégré aux réglages globaux sans toucher aux autres options.
    const valeur = Number(pourcent);
    if (!Number.isInteger(valeur) || valeur < 0 || valeur > 50) {
      setMessage("Indique un pourcentage entier, entre 0 et 50.");
      return;
    }
    setEnvoi(true);
    setMessage("");
    const suivant = { ...reglages, promotion: { actif: reglages.promotion.actif, pourcent: valeur } };
    try {
      const reponse = await fetch("/api/admin/reglages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(suivant),
      });
      const corps = (await reponse.json()) as Reglages;
      if (!reponse.ok) {
        setMessage(corps.message ?? "La promotion n'a pas été enregistrée.");
        return;
      }
      setReglages({ ...vide, ...corps, promotion: corps.promotion ?? suivant.promotion });
      setPourcent(String(corps.promotion?.pourcent ?? valeur));
      setMessage("Enregistré. Le click & collect recalcule avec ce pourcentage.");
    } catch {
      setMessage("La promotion n'a pas été enregistrée.");
    } finally {
      setEnvoi(false);
    }
  }

  const maisons = spots.map((spot) => spot.city).join(" et ");

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <div>
        <h1 className="font-display text-4xl">Promotions</h1>
        <p className="mt-3 text-base leading-relaxed text-charbon/70">
          Tu définis la remise du click & collect. Elle vaut pour {maisons}. Il n'y a pas de code à saisir : le serveur l'applique tout seul.
        </p>
      </div>
      <form onSubmit={(event) => void enregistrer(event)} className="space-y-6 rounded-3xl bg-white px-6 py-6">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setReglages({ ...reglages, promotion: { ...reglages.promotion, actif: true } })}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${reglages.promotion.actif ? "bg-charbon text-ivoire" : "bg-ivoire"}`}
          >
            Ouverte
          </button>
          <button
            type="button"
            onClick={() => setReglages({ ...reglages, promotion: { ...reglages.promotion, actif: false } })}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${reglages.promotion.actif ? "bg-ivoire" : "bg-charbon text-ivoire"}`}
          >
            Fermée
          </button>
        </div>
        <label className="block text-sm font-semibold">
          Pourcentage
          <input
            inputMode="numeric"
            value={pourcent}
            onChange={(event) => setPourcent(event.target.value)}
            className="mt-2 block w-28 rounded-xl border border-charbon/15 px-3 py-3 text-lg"
          />
        </label>
        <p className="text-sm leading-relaxed text-charbon/65">
          {reglages.promotion.actif
            ? `Le click & collect est à −${reglages.promotion.pourcent} %. La livraison et le sur place restent au tarif de la carte.`
            : "Aucune remise n'est déduite du click & collect."}
        </p>
        {message ? <p className="text-sm font-semibold">{message}</p> : null}
        <button type="submit" disabled={envoi} className="min-h-11 rounded-full bg-vert px-5 text-sm font-semibold text-white disabled:opacity-60">
          {envoi ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}
