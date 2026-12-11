/** Fenêtre d’inscription à la newsletter, ouverte automatiquement ou à la demande. */
import { useEffect, useId, useState, type FormEvent } from "react";
import { ChampHoneypot, estSpamHoneypot } from "./ChampHoneypot";
import { useLoyalty } from "../hooks/useFidelite";

export function NewsletterPopup() {
  const { newsletterRequest, newsletterDismissed, dismissNewsletter, subscribe } = useLoyalty();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const titleId = useId();

  useEffect(() => {
    if (newsletterDismissed) return;
    const timeout = window.setTimeout(() => setOpen(true), 800);
    return () => window.clearTimeout(timeout);
  }, [newsletterDismissed]);

  useEffect(() => {
    if (newsletterRequest > 0) setOpen(true);
  }, [newsletterRequest]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (estSpamHoneypot(honeypot)) {
      setOpen(false);
      return;
    }
    subscribe(email);
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-charbon/45 p-4 pb-24" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="menu-rise max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-[1.6rem] bg-white p-5 shadow-carte sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src="/images/newsletter-plateau.jpg"
          alt="Plateau GAMAUS avec poulet braisé, bissap et accompagnements."
          className="h-64 w-full rounded-2xl object-cover object-top"
        />
        <p className="mt-4 text-xs font-bold tracking-[0.18em] text-terre uppercase">Newsletter</p>
        <h2 id={titleId} className="mt-2 font-display text-3xl leading-none font-bold tracking-[0.08em]">
          Les offres, avant tout le monde.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-charbon/75">
          Inscris-toi à la newsletter et reçois nos offres exclusives, promotions et nouveautés en avant-première.
        </p>
        <form className="relative mt-5" onSubmit={onSubmit}>
          <ChampHoneypot value={honeypot} onChange={setHoneypot} />
          <label className="block text-sm font-semibold" htmlFor="newsletter-email">
            E-mail
            <input
              id="newsletter-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-charbon/10 bg-ivoire px-4 py-3 font-normal outline-none focus:border-terre"
            />
          </label>
          <button type="submit" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-vert px-5 text-sm font-semibold text-white">
            Je m’inscris
          </button>
        </form>
        <button
          type="button"
          className="mt-3 w-full text-sm font-semibold text-charbon/60"
          onClick={() => {
            dismissNewsletter();
            close();
          }}
        >
          Plus tard
        </button>
      </div>
    </div>
  );
}
