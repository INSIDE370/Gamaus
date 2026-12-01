// Page de contact : rassemble les coordonnées des restaurants et prépare la prise de contact.
import { useState, type FormEvent } from "react";
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { Button } from "../composants/Bouton";
import { ChampHoneypot, estSpamHoneypot } from "../composants/ChampHoneypot";
import { OpeningHours } from "../composants/HorairesOuverture";
import { resumeHoraires } from "../outils/horaires";
import { usePageMeta } from "../outils/referencement";

export function ContactPage() {
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [erreur, setErreur] = useState("");
  const aulnay = spots.find((spot) => spot.id === "aulnay-sous-bois") ?? spots[0];
  const actions = [
    {
      kicker: "Livraison",
      title: "Chez toi",
      text: "Paiement en ligne ou en espèces. Les frais de course ne sont pas ajoutés.",
      href: "/commander",
      label: "Commander en livraison",
    },
    {
      kicker: "Click & collect",
      title: "À emporter",
      text: "Tu commandes, tu récupères au restaurant.",
      href: "/carte?service=emporter",
      label: "Commander à emporter",
    },
    {
      kicker: "Sur place",
      title: "Au restaurant",
      text: aulnay ? `Tu manges au ${aulnay.street}.` : "Tu manges au restaurant.",
      href: aulnay?.mapsDirections ?? "/restaurants",
      label: "Itinéraire",
    },
  ];

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setErreur("");
    // Le champ invisible écarte les robots avant de préparer le message du client.
    if (estSpamHoneypot(honeypot)) {
      setErreur("Envoi refusé.");
      return;
    }
    if (note.trim().length < 10) {
      setErreur("Écris au moins quelques mots (10 caractères).");
      return;
    }
    setReady(true);
  }

  usePageMeta(
    aulnay ? `Contact | GAMAUS, restaurant africain ${aulnay.city} ${aulnay.postalCode}` : "Contact | GAMAUS",
    aulnay
      ? `GAMAUS, ${aulnay.street}, ${aulnay.postalCode} ${aulnay.city}. Itinéraire, téléphone et horaires du restaurant africain.`
      : "Itinéraire, téléphone et horaires des restaurants GAMAUS.",
    "/contact",
  );

  return (
    <>
      <section className="mx-auto w-full max-w-7xl overflow-x-clip px-4 py-10 md:px-8 md:py-12">
        <div className="menu-rise mx-auto grid max-w-5xl items-stretch overflow-hidden rounded-[1.6rem] bg-white shadow-carte lg:grid-cols-[minmax(0,1.15fr)_minmax(16rem,22rem)]">
          <div className="flex flex-col justify-between gap-6 px-5 py-6 md:px-7 md:py-7">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-terre uppercase">Contact</p>
              <h1 className="mt-2 font-display text-4xl leading-none font-bold tracking-tight md:text-5xl">Contact</h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-charbon/70">
                Tu manges sur place, tu récupères, ou on te livre.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {spots.map((spot) => (
                <li key={spot.id} className="rounded-2xl bg-ivoire p-4">
                  <p className="font-display text-2xl leading-none font-bold text-[#e4572e]">{spot.city}</p>
                  <p className="mt-3 text-sm leading-relaxed">
                    {spot.street}
                    <br />
                    {spot.postalCode} {spot.city}
                  </p>
                  <p className="mt-2 text-sm text-charbon/70">{resumeHoraires(spot.hours)}</p>
                  <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
                    <a className="text-terre" href={`tel:${spot.phoneTel}`}>
                      {spot.phoneDisplay}
                    </a>
                    <a className="text-terre" href={spot.mapsDirections} target="_blank" rel="noopener noreferrer">
                      Itinéraire
                    </a>
                  </p>
                </li>
              ))}
            </ul>
            <ul className="grid gap-2 sm:grid-cols-3">
              {actions.map((action) => (
                <li key={action.kicker}>
                  <Button href={action.href} variant="vert" className="w-full px-3 text-xs">
                    {action.label}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
          <div className="overflow-hidden bg-[#3E3C03]">
            <img
              src="/images/contact-portrait.jpg"
              alt="Femme en tenue wax et bijoux dorés, sur fond vert"
              className="aspect-[724/1024] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl space-y-6 px-4 pb-16 md:px-8">
        <form id="message" className="reveal relative scroll-mt-24 rounded-[1.6rem] bg-white p-6 shadow-carte md:p-8" onSubmit={onSubmit}>
          <ChampHoneypot value={honeypot} onChange={setHoneypot} />
          <p className="text-xs font-semibold tracking-[0.18em] text-terre uppercase">Message</p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">Écris-nous.</h2>
          <p className="mt-2 text-sm leading-relaxed text-charbon/70">
            Il n'y a pas d'adresse mail publique. Tu écris ici, puis tu appelles : le message reste sur cette page.
          </p>
          <label className="mt-6 block text-sm font-semibold">
            Message
            <textarea
              required
              minLength={10}
              maxLength={2000}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={5}
              className="mt-2 w-full resize-none rounded-2xl border border-charbon/10 bg-ivoire px-4 py-3 outline-none focus:border-terre"
            />
          </label>
          <Button type="submit" variant="vert" className="mt-6">
            Préparer le message
          </Button>
          {erreur ? <p className="mt-4 text-sm font-semibold text-fire">{erreur}</p> : null}
          {ready ? (
            <p className="menu-rise mt-4 rounded-2xl bg-sable px-4 py-3 text-sm font-semibold">Message prêt. Appelle Aulnay ou Drancy pour le dire.</p>
          ) : null}
          <ul className="mt-6 flex flex-wrap gap-2">
            {restaurant.practical.map((item) => (
              <li key={item} className="rounded-full bg-sable px-3 py-1.5 text-sm font-semibold">
                {item}
              </li>
            ))}
          </ul>
          {restaurant.socials.length > 0 ? (
            <p className="mt-5 text-sm">
              {restaurant.socials.map((social, index) => (
                <span key={social.name}>
                  {index > 0 ? <span className="px-2 text-charbon/30">·</span> : null}
                  <a href={social.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-terre">
                    {social.name}
                  </a>
                </span>
              ))}
            </p>
          ) : null}
        </form>

        <div id="coordonnees" className="mx-auto grid max-w-5xl items-start gap-4 md:grid-cols-2">
          {spots.map((spot, index) => (
            <article
              key={spot.id}
              className="reveal hover-lift overflow-hidden rounded-[1.4rem] bg-white shadow-carte"
              style={{ transitionDelay: `${index * 90}ms` }}
            >
              <div className="overflow-hidden">
                <img src={spot.image} alt={spot.imageAlt} className="contact-drift h-28 w-full object-cover" />
              </div>
              <div className="p-4">
                <h2 className="font-display text-xl font-bold">{spot.city}</h2>
                <p className="mt-1 text-sm text-charbon/70">
                  {spot.street}, {spot.postalCode} {spot.city}
                </p>
                <div className="mt-3 [&_li]:py-1 [&_li]:text-xs [&_p]:text-xs [&_ul]:mt-2">
                  <OpeningHours detailed hours={spot.hours} tone="light" />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button href={`tel:${spot.phoneTel}`} variant="vert" className="min-h-9 px-4 py-2 text-xs">
                    {spot.phoneDisplay}
                  </Button>
                  <Button href={spot.mapsDirections} variant="ghost" className="min-h-9 px-4 py-2 text-xs">
                    Itinéraire
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="itineraire" className="scroll-mt-24 mx-auto w-full max-w-5xl px-4 pb-16 md:px-8">
        <div className="reveal overflow-hidden rounded-[1.4rem] bg-white shadow-carte">
          <iframe
            title={aulnay ? `Plan : GAMAUS, ${aulnay.street}, ${aulnay.postalCode} ${aulnay.city}` : "Plan GAMAUS"}
            src={aulnay?.mapsEmbed}
            className="h-52 w-full border-0 md:h-64"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="text-sm text-charbon/70">{aulnay ? `${aulnay.street}, ${aulnay.postalCode} ${aulnay.city}` : ""}</p>
            <Button href={restaurant.mapsPlace} variant="vert" className="min-h-9 px-4 py-2 text-xs">
              Ouvrir le plan
            </Button>
          </div>
        </div>
      </section>

    </>
  );
}
