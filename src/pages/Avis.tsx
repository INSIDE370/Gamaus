// Page des avis : présente les retours publiés et envoie les nouvelles contributions en modération.
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ChampHoneypot, estSpamHoneypot } from "../composants/ChampHoneypot";
import { FaqList } from "../composants/ListeFaq";
import { ReviewCard } from "../composants/CarteAvis";
import { useAvisPublies } from "../hooks/useAvis";
import { usePageMeta } from "../outils/referencement";

const questions = [
  {
    q: "Les avis viennent d'où ?",
    a: "Les citations Google et Uber Eats sont reprises telles quelles. Un avis laissé ici est lu avant d'être publié.",
  },
  {
    q: "On mange sur place ?",
    a: "Oui. Tu peux aussi emporter ou te faire livrer.",
  },
  {
    q: "C'est halal ?",
    a: "Oui. Le restaurant l'indique avec les titres-restaurant.",
  },
];

const champ =
  "mt-2 w-full border-2 border-ink bg-white px-4 py-3 text-base text-ink outline-none placeholder:text-ink/40 focus:border-fire focus:ring-2 focus:ring-sun/50";

export function ReviewsPage() {
  const published = useAvisPublies();
  const [author, setAuthor] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [sent, setSent] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  usePageMeta(
    "Avis clients | GAMAUS",
    "Avis publics sur GAMAUS. Laisse le tien : prénom, note et commentaire.",
    "/avis",
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSent("");
    // Un avis valide rejoint la file de modération avant toute publication.
    if (estSpamHoneypot(honeypot)) {
      setSent("Envoi refusé.");
      return;
    }
    if (author.trim().length < 2) {
      setSent("Indique ton prénom.");
      return;
    }
    if (text.trim().length < 15) {
      setSent("Le commentaire est trop court.");
      return;
    }
    setEnvoi(true);
    try {
      const reponse = await fetch("/api/avis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ author: author.trim(), text: text.trim(), rating }),
      });
      const corps = (await reponse.json()) as { message?: string };
      if (!reponse.ok) {
        setSent(corps.message ?? "L'avis n'a pas été envoyé.");
        return;
      }
      setAuthor("");
      setText("");
      setRating(5);
      setSent(corps.message ?? "Merci. Ton avis est dans la file.");
    } catch {
      setSent("L'avis n'a pas été envoyé.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <article className="mx-auto max-w-5xl px-4 py-12 md:px-8 md:py-16">
      <section className="overflow-hidden border-4 border-ink bg-paper shadow-[8px_8px_0_#140d08]">
        <img
          src="/images/avis-bande.jpg"
          alt="Trois amis à table : poulet braisé, riz, alloco et jus"
          className="mx-auto block h-56 w-full max-w-4xl border-b-4 border-ink object-cover object-[center_32%] md:h-64"
        />
        <div className="px-5 py-6 md:px-7 md:py-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center text-fire">Avis clients</p>
            <h1 className="mt-3 font-display text-4xl leading-none font-normal tracking-wide uppercase md:text-5xl">
              Goûter, c'est <em className="text-fire not-italic">revenir.</em>
            </h1>
            <p className="mt-4 text-base leading-relaxed font-semibold text-ink/80">
              Citations Google et Uber Eats, et avis lus avant publication.
            </p>
          </div>
          {published.length === 0 ? (
            <p className="mt-8 text-center text-sm font-semibold text-ink/70">Aucun avis publié pour l’instant.</p>
          ) : null}
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {published.map((review) => (
              <li key={review.id}>
                <ReviewCard review={review} compact />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
        <section id="laisser-avis" className="scroll-mt-24">
          <form
            className="relative border-4 border-ink bg-white p-6 shadow-[8px_8px_0_#140d08] md:p-8"
            onSubmit={onSubmit}
          >
            <ChampHoneypot value={honeypot} onChange={setHoneypot} />
            <p className="text-xs font-extrabold tracking-[0.18em] text-fire uppercase">Votre avis</p>
            <h2 className="mt-2 font-sans text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
              Laisse ton avis
            </h2>
            <p className="mt-2 text-sm leading-relaxed font-medium text-ink/75">
              Prénom, note et commentaire. Il est lu avant d’être publié.
            </p>
            <label className="mt-6 block text-sm font-bold text-ink">
              Prénom
              <input
                required
                minLength={2}
                maxLength={40}
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                className={champ}
                placeholder="Ton prénom"
              />
            </label>
            <fieldset className="mt-5">
              <legend className="text-sm font-bold text-ink">Note</legend>
              <div className="mt-2 flex gap-1" role="group" aria-label="Note sur 5">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} sur 5`}
                    aria-pressed={rating === value}
                    className={`min-h-11 min-w-11 text-2xl leading-none ${
                      value <= rating ? "text-sun drop-shadow-[1px_1px_0_#140d08]" : "text-ink/25"
                    }`}
                    onClick={() => setRating(value)}
                  >
                    ★
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="mt-5 block text-sm font-bold text-ink">
              Commentaire
              <textarea
                required
                minLength={15}
                maxLength={2000}
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={5}
                className={`${champ} resize-none`}
                placeholder="Ce que tu as aimé…"
              />
            </label>
            <button type="submit" disabled={envoi} className="btn leaf mt-6 w-full justify-center disabled:opacity-60">
              {envoi ? "Envoi…" : "Envoyer mon avis"}
            </button>
            {sent ? (
              <p className="mt-4 border-2 border-ink bg-sun px-4 py-3 text-sm font-bold text-ink">{sent}</p>
            ) : null}
          </form>
        </section>

        <section className="border-4 border-ink bg-white p-6 shadow-[8px_8px_0_#140d08] md:p-8">
          <p className="text-xs font-extrabold tracking-[0.18em] text-fire uppercase">FAQ</p>
          <h2 className="mt-2 font-sans text-2xl font-extrabold tracking-tight text-ink md:text-3xl">
            Questions fréquentes
          </h2>
          <div className="mt-6">
            <FaqList items={questions} />
          </div>
          <Link to="/contact#message" className="mt-6 inline-block text-sm font-bold text-leaf underline decoration-2 underline-offset-4 hover:text-fire">
            Autres questions
          </Link>
        </section>
      </div>
    </article>
  );
}
