// Page de contact : rassemble les coordonnées des restaurants et prépare la prise de contact.
import { useState, type FormEvent, type ReactNode } from "react";
import { spots } from "../donnees/lieux";
import { restaurant } from "../donnees/restaurant";
import { Button } from "../composants/Bouton";
import { ChampHoneypot, estSpamHoneypot } from "../composants/ChampHoneypot";
import { resumeHoraires } from "../outils/horaires";
import { usePageMeta } from "../outils/referencement";

// Petites icônes du bloc « Écris-nous ».
const svg = (chemin: ReactNode, classe = "h-4 w-4") => (
  <svg viewBox="0 0 24 24" className={classe} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {chemin}
  </svg>
);

const iconesOptions: Record<string, ReactNode> = {
  Halal: svg(
    <>
      <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10" />
      <path d="M17 21V3c-2 1.5-3 4-3 7s1 3 3 3" />
    </>,
  ),
  "Sur place": svg(
    <>
      <path d="M12 21s6-5.5 6-11a6 6 0 0 0-12 0c0 5.5 6 11 6 11z" />
      <circle cx="12" cy="10" r="2" />
    </>,
  ),
  "À emporter": svg(
    <>
      <path d="M6 8h12l-1 12H7z" />
      <path d="M9 8a3 3 0 0 1 6 0" />
    </>,
  ),
  Livraison: svg(
    <>
      <path d="M3 7h11v9H3z" />
      <path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>,
  ),
};

const iconesReseaux: Record<string, ReactNode> = {
  Instagram: svg(
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" />
    </>,
    "h-4 w-4",
  ),
  TikTok: svg(<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.2 4.2 5 4.5" />, "h-4 w-4"),
};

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
    <div className="mx-auto flex w-full max-w-[1560px] flex-col gap-4 overflow-x-clip px-4 py-8 md:px-8 md:py-10">
      <section>
        <div className="menu-rise grid items-stretch overflow-hidden rounded-[1.4rem] bg-white shadow-carte lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="flex flex-col gap-4 px-5 py-5 md:px-7 md:py-6">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-terre uppercase">Contact</p>
              <h1 className="mt-2 font-display text-4xl leading-none font-bold tracking-[0.1em] md:text-5xl">Contact</h1>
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
          <div className="relative h-56 overflow-hidden sm:h-64 lg:h-auto">
            <img
              src="/images/contact-portrait.png?v=10"
              alt="Bol de riz et poulet braisé sur une table, avec une épingle de contact sur un plan"
              className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              width={800}
              height={800}
              decoding="async"
            />
          </div>
        </div>
      </section>

      <section>
        <form
          id="message"
          className="reveal relative scroll-mt-24 grid overflow-hidden rounded-[1.4rem] bg-leaf text-paper shadow-carte lg:grid-cols-[minmax(0,1.05fr)_minmax(18rem,0.9fr)]"
          onSubmit={onSubmit}
        >
          <ChampHoneypot value={honeypot} onChange={setHoneypot} />
          <div className="relative z-10 flex flex-col gap-2.5 px-5 py-3.5 md:px-6 md:py-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-sun px-3 py-1 text-xs font-extrabold tracking-[0.18em] text-ink uppercase">
                {svg(<path d="M4 5h16v11H8l-4 4z" />, "h-3.5 w-3.5")}
                Message
              </span>
              <h2 className="font-display text-3xl leading-none font-bold tracking-[0.06em]">
                Écris-<span className="text-sun">nous.</span>
              </h2>
            </div>
            <p className="max-w-lg text-sm leading-snug text-paper/85">
              Il n&apos;y a pas d&apos;adresse mail publique. Tu écris ici, puis tu appelles : le message reste sur cette page.
            </p>

            <div className="relative">
              <label htmlFor="message-texte" className="sr-only">
                Message
              </label>
              <textarea
                id="message-texte"
                required
                minLength={10}
                maxLength={2000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                placeholder="Pose ta question, donne un avis ou un message…"
                className="w-full resize-none rounded-2xl border-0 bg-paper px-4 py-2 pr-12 text-sm text-ink outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-sun"
              />
              <button
                type="submit"
                aria-label="Préparer le message"
                className="absolute right-2 bottom-2 grid h-8 w-8 place-items-center rounded-full bg-sun text-ink transition hover:brightness-95"
              >
                {svg(<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />, "h-3.5 w-3.5")}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-sun px-4 py-2 text-xs font-extrabold tracking-[0.12em] text-ink uppercase transition hover:brightness-95"
              >
                {svg(<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />, "h-3.5 w-3.5")}
                Préparer le message
              </button>
              {restaurant.practical.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-xs font-semibold text-ink">
                  {iconesOptions[item]}
                  {item}
                </span>
              ))}
              {restaurant.socials.map((social) => (
                <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold transition hover:text-sun">
                  {iconesReseaux[social.name]}
                  {social.name}
                </a>
              ))}
            </div>

            {erreur ? <p className="text-sm font-semibold text-sun">{erreur}</p> : null}
            {ready ? (
              <p className="menu-rise rounded-2xl bg-paper/15 px-4 py-2 text-sm font-semibold">
                Message prêt. Appelle Aulnay ou Drancy pour le dire.
              </p>
            ) : null}
          </div>

          <div className="relative h-32 overflow-hidden bg-leaf sm:h-36 lg:h-auto">
            <img
              src="/images/contact-message.png?v=15"
              alt="Bol de riz rouge et poulet braisé sur tissu wax"
              className="absolute inset-0 h-full w-full object-cover object-center saturate-[1.05]"
              width={819}
              height={545}
              decoding="async"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-leaf via-leaf/50 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-leaf/15" />
          </div>
        </form>
      </section>

      <section id="coordonnees">
        <div className="reveal overflow-hidden rounded-[1.4rem] bg-white shadow-carte">
          <div className="grid sm:grid-cols-2">
            {spots.map((spot) => (
              <article key={spot.id} className="min-w-0">
                <a href={`/restaurants/${spot.id}`} className="group relative block overflow-hidden">
                  <img
                    src={spot.image}
                    alt={spot.imageAlt}
                    className="aspect-[16/9] h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] md:max-h-40"
                    width={640}
                    height={480}
                    decoding="async"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 to-transparent px-3 pt-8 pb-2.5">
                    <span className="font-display text-xl tracking-[0.1em] text-paper">{spot.city}</span>
                  </span>
                </a>
                <div className="space-y-2 px-4 py-3">
                  <p className="flex items-start gap-2 text-sm text-charbon/80">
                    {svg(
                      <>
                        <path d="M12 21s6-5.5 6-11a6 6 0 0 0-12 0c0 5.5 6 11 6 11z" />
                        <circle cx="12" cy="10" r="2" />
                      </>,
                      "mt-0.5 h-4 w-4 shrink-0",
                    )}
                    <span>
                      {spot.street}, {spot.postalCode} {spot.city}
                    </span>
                  </p>
                  <p className="flex items-start gap-2 text-sm text-charbon/80">
                    {svg(
                      <>
                        <circle cx="12" cy="12" r="8" />
                        <path d="M12 8v5l3 2" />
                      </>,
                      "mt-0.5 h-4 w-4 shrink-0",
                    )}
                    <span>{resumeHoraires(spot.hours)}. Dimanche fermé.</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button href={`tel:${spot.phoneTel}`} variant="vert" className="min-h-9 px-2 py-2 text-xs">
                      <span className="inline-flex items-center justify-center gap-1.5">
                        {svg(<path d="M6 3h3l2 5-2 1a12 12 0 0 0 5 5l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z" />, "h-3.5 w-3.5")}
                        {spot.phoneDisplay}
                      </span>
                    </Button>
                    <Button href={spot.mapsDirections} variant="ghost" className="min-h-9 px-2 py-2 text-xs">
                      Itinéraire
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="flex justify-center px-4 pb-4">
            <Button href="/restaurants" variant="safran" size="sm" className="px-4 text-sm tracking-[0.12em]">
              Voir nos restaurants
            </Button>
          </div>
        </div>
      </section>

      <section id="itineraire" className="scroll-mt-24">
        <div className="reveal overflow-hidden rounded-[1.4rem] bg-white shadow-carte">
          <iframe
            title={aulnay ? `Plan : GAMAUS, ${aulnay.street}, ${aulnay.postalCode} ${aulnay.city}` : "Plan GAMAUS"}
            src={aulnay?.mapsEmbed}
            className="h-36 w-full border-0 md:h-44"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="flex items-center gap-2 text-sm text-charbon/80">
              {svg(
                <>
                  <path d="M12 21s6-5.5 6-11a6 6 0 0 0-12 0c0 5.5 6 11 6 11z" />
                  <circle cx="12" cy="10" r="2" />
                </>,
                "h-4 w-4 shrink-0",
              )}
              {aulnay ? `${aulnay.street}, ${aulnay.postalCode} ${aulnay.city}` : ""}
            </p>
            <Button href={restaurant.mapsPlace} variant="vert" className="min-h-9 px-4 py-2 text-xs">
              Ouvrir le plan
            </Button>
          </div>
        </div>
      </section>

    </div>
  );
}
