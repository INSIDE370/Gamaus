// Tunnel de commande : collecte le service, les coordonnées, le créneau et le moyen de paiement.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChampHoneypot, estSpamHoneypot } from "../composants/ChampHoneypot";
import { CartPanel } from "../composants/Panier";
import { ServiceMode } from "../composants/ModeService";
import { ServiceDetails } from "../composants/ParcoursService";
import { orderTotals } from "../donnees/fidelite";
import { spots } from "../donnees/lieux";
import { useCart } from "../hooks/usePanier";
import { Button } from "../composants/Bouton";
import { CardChoice } from "../composants/ChoixCarte";
import { ChoixCreneau } from "../composants/ChoixCreneau";
import { formatPrice } from "../outils/prix";
import { usePageMeta } from "../outils/referencement";
import { vueFacture, type CommandeEnregistree } from "../outils/calculCommande";
import { memoriserFacture } from "../outils/historique";
import { noterChangementSuivi } from "../outils/notificationsSuivi";

function Etape({ numero, titre, children }: { numero: number; titre?: string; children: ReactNode }) {
  return (
    <section className="border-4 border-ink bg-paper p-5 shadow-[8px_8px_0_#140d08] sm:p-6 [&_[role=group]]:border-2 [&_[role=group]]:shadow-none">
      {titre ? (
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun font-display text-lg text-ink">{numero}</span>
          <h2 className="font-display text-2xl font-normal uppercase sm:text-3xl">{titre}</h2>
        </div>
      ) : (
        <div className="mb-3 flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun font-display text-lg text-ink">{numero}</span>
        </div>
      )}
      {children}
    </section>
  );
}

export function OrderPage() {
  const navigate = useNavigate();
  const {
    lines,
    count,
    subtotal,
    fulfillment,
    clear,
    remiseCollect,
    restaurantId,
    adresse,
    devis,
    recompenseId,
    fraisPaiementCarte,
    paiementEnLigne,
  } = useCart();
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [date, setDate] = useState("");
  const [heure, setHeure] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [paiement, setPaiement] = useState(false);
  const [message, setMessage] = useState("");
  const [creneauxActifs, setCreneauxActifs] = useState(true);
  const [commande, setCommande] = useState<CommandeEnregistree | null>(null);
  const cle = useRef(crypto.randomUUID());
  const spot = spots.find((item) => item.id === restaurantId) ?? spots[0];
  const delivery = fulfillment === "livraison";
  const pickup = fulfillment === "emporter";
  const onsite = fulfillment === "surplace";
  const { discount, total } = orderTotals(subtotal, fulfillment, remiseCollect);
  const title = delivery ? "Livraison" : onsite ? "Sur place" : "Click & collect";
  const frais = devis?.ok && devis.applique ? devis.frais : 0;
  const base = Math.round((total + frais) * 100) / 100;
  const fraisCarte = paiementEnLigne.actif ? fraisPaiementCarte(base) : 0;
  const totalAffiche = Math.round((base + fraisCarte) * 100) / 100;
  const totalEspeces = base;
  const reserveCreneau = creneauxActifs && !onsite;
  const bloque =
    devis?.ok === false ||
    (delivery && adresse.trim().length < 8) ||
    (reserveCreneau && (!date || !heure));

  useEffect(() => {
    const controleur = new AbortController();
    void fetch("/api/service", { signal: controleur.signal })
      .then((reponse) => reponse.json())
      .then((corps: { creneauxActifs?: boolean }) => {
        setCreneauxActifs(corps.creneauxActifs !== false);
        const aujourdhui = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
        setDate((actuelle) => actuelle || aujourdhui);
      })
      .catch(() => {
        const aujourdhui = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
        setDate((actuelle) => actuelle || aujourdhui);
      });
    return () => controleur.abort();
  }, []);

  usePageMeta(
    `${title} | Commander GAMAUS`,
    "Livraison et click & collect : tu choisis le mode, tu paies, le restaurant prépare.",
    "/commander",
  );

  async function envoyer(event: FormEvent) {
    event.preventDefault();
    if (count === 0 || envoi || !spot || bloque || estSpamHoneypot(honeypot)) return;
    // Le paiement en espèces crée immédiatement la commande et son suivi.
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/commande", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          cle: cle.current,
          restaurantId: spot.id,
          fulfillment,
          nom,
          telephone,
          date,
          heure,
          adresse,
          lines: lines.map((line) => ({ productId: line.productId, quantity: line.quantity, options: line.options, note: line.note })),
          ...(recompenseId ? { recompenseId } : {}),
        }),
      });
      const corps = (await reponse.json()) as CommandeEnregistree & { message?: string };
      if (!reponse.ok || !corps.numero || !corps.cle) {
        setMessage(corps.message ?? "La commande n’a pas été enregistrée.");
        return;
      }
      setCommande(corps);
      // On conserve une copie locale de la facture avant de vider le panier.
      const facture = vueFacture(corps);
      memoriserFacture(facture);
      noterChangementSuivi(facture);
      clear();
      cle.current = crypto.randomUUID();
      navigate(`/suivi/${corps.cle}`);
    } catch {
      setMessage("La commande n’a pas pu partir. Réessaie dans un instant.");
    } finally {
      setEnvoi(false);
    }
  }

  async function payer() {
    if (count === 0 || paiement || envoi || !spot || bloque || estSpamHoneypot(honeypot)) return;
    // Le serveur prépare la session Stripe puis le navigateur prend le relais.
    setPaiement(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/paiement/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          cle: cle.current,
          restaurantId: spot.id,
          fulfillment,
          nom,
          telephone,
          date,
          heure,
          adresse,
          lines: lines.map((line) => ({ productId: line.productId, quantity: line.quantity, options: line.options, note: line.note })),
          ...(recompenseId ? { recompenseId } : {}),
        }),
      });
      const corps = (await reponse.json()) as { url?: string; message?: string };
      if (!reponse.ok || !corps.url) {
        setMessage(corps.message ?? "Le paiement n'a pas pu s'ouvrir.");
        setPaiement(false);
        return;
      }
      window.location.assign(corps.url);
    } catch {
      setMessage("Le paiement n'a pas pu s'ouvrir. Réessaie dans un instant.");
      setPaiement(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">
      <div className="menu-rise overflow-hidden border-4 border-ink bg-ink px-6 py-7 text-paper shadow-[8px_8px_0_#ff4a1c] sm:px-8 sm:py-8">
        <p className="font-display text-sm tracking-[0.18em] text-sun uppercase">Commander</p>
        <h1 className="mt-2 font-display text-5xl leading-[0.95] font-normal uppercase sm:text-6xl">{title}</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-paper/80">
          {delivery
            ? "Adresse, créneau, paiement. Le restaurant prépare, puis la course part."
            : pickup
              ? "Restaurant, créneau de retrait, paiement. Tu récupères ta commande au moment choisi."
              : "Tu commandes pour manger sur place. Paiement en ligne ou en espèces."}
        </p>
        {discount > 0 ? (
          <p className="mt-3 text-sm font-semibold text-sun">Avantage click & collect : −{formatPrice(discount)}</p>
        ) : null}
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <form className="relative space-y-4" onSubmit={envoyer}>
          <ChampHoneypot value={honeypot} onChange={setHoneypot} />
          <Etape numero={1} titre="Mode de commande">
            <ServiceMode />
          </Etape>

          <Etape numero={2} titre={delivery ? "Adresse de livraison" : "Point de retrait"}>
            <ServiceDetails encadre={false} />
          </Etape>

          <Etape numero={3} titre="Tes coordonnées">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold sm:col-span-2">
                Nom
                <input required minLength={2} maxLength={80} value={nom} onChange={(event) => setNom(event.target.value)} className="mt-2 w-full border-2 border-ink bg-paper px-4 py-3" />
              </label>
              <label className="block text-sm font-semibold sm:col-span-2">
                Téléphone
                <input required type="tel" autoComplete="tel" inputMode="tel" minLength={10} maxLength={20} pattern="[0-9 +().-]{10,20}" value={telephone} onChange={(event) => setTelephone(event.target.value)} className="mt-2 w-full border-2 border-ink bg-paper px-4 py-3" />
              </label>
            </div>
          </Etape>

          {reserveCreneau || onsite ? (
            <Etape numero={4} titre={onsite ? "Heure" : undefined}>
              {onsite ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Jour
                    <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 w-full border-2 border-ink bg-paper px-4 py-3" />
                  </label>
                  <label className="block text-sm font-semibold">
                    Heure
                    <input type="time" value={heure} onChange={(event) => setHeure(event.target.value)} className="mt-2 w-full border-2 border-ink bg-paper px-4 py-3" />
                  </label>
                </div>
              ) : (
                <ChoixCreneau
                  restaurantId={spot?.id ?? restaurantId}
                  date={date}
                  heure={heure}
                  onDate={setDate}
                  onHeure={setHeure}
                  obligatoire={reserveCreneau}
                />
              )}
            </Etape>
          ) : null}

          <Etape numero={5} titre="Paiement">
            <div className="space-y-4">
              <CardChoice />
              {count > 0 ? (
                <div className="space-y-1 text-sm">
                  {devis?.applique && devis.ok ? <p className="font-semibold">Frais de course {formatPrice(devis.frais)}</p> : null}
                  {fraisCarte > 0 ? (
                    <p className="font-semibold">
                      Frais de paiement en ligne {formatPrice(fraisCarte)}
                      <span className="font-normal text-ink/70"> ({paiementEnLigne.pourcent} % + {formatPrice(paiementEnLigne.fixe)})</span>
                    </p>
                  ) : null}
                  <p className="font-semibold">Total par carte {formatPrice(totalAffiche)}</p>
                  <p className="text-ink/70">Total en espèces {formatPrice(totalEspeces)}</p>
                </div>
              ) : null}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="button" variant="vert" className="w-full sm:min-w-56 sm:flex-1" disabled={count === 0 || envoi || paiement || bloque} onClick={() => void payer()}>
                  {paiement ? "Ouverture du paiement carte…" : "Payer par carte"}
                </Button>
                <Button type="submit" variant="ghost" className="w-full sm:w-auto" disabled={count === 0 || envoi || paiement || bloque}>
                  {envoi ? "Envoi…" : delivery ? "Espèces à la livraison" : "Espèces au restaurant"}
                </Button>
              </div>
              {count === 0 ? (
                <p className="text-sm text-ink/70">
                  Le panier est vide.{" "}
                  <Link to="/carte" className="font-semibold underline">
                    Voir la carte
                  </Link>
                </p>
              ) : null}
              {message ? <p className="border-2 border-ink bg-sun px-4 py-3 text-sm font-semibold">{message}</p> : null}
              {commande ? (
                <p className="border-2 border-ink bg-sun px-4 py-3 text-sm font-semibold">
                  Commande {commande.numero} reçue pour {commande.restaurant}. Total {formatPrice(commande.total)}.
                </p>
              ) : null}
            </div>
          </Etape>
        </form>

        <aside>
          <CartPanel resume />
        </aside>
      </div>
    </div>
  );
}
