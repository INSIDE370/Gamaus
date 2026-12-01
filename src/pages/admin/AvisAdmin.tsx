// Modération des avis : publication, refus et retrait des contributions du site public.
import { useEffect, useState } from "react";
import type { FicheAvis } from "../../donnees/avisPublique";

type FileAvis = { attente: FicheAvis[]; publies: FicheAvis[]; hors: FicheAvis[] };

const vide: FileAvis = { attente: [], publies: [], hors: [] };

function etoiles(note: number | undefined) {
  if (typeof note !== "number") return null;
  return `${"★".repeat(note)}${"☆".repeat(5 - note)}`;
}

function CarteAvis({
  avis,
  actions,
  envoi,
  onDecision,
}: {
  avis: FicheAvis;
  actions: { decision: "publier" | "refuser" | "retirer"; label: string; fort?: boolean }[];
  envoi: string | null;
  onDecision: (id: string, decision: "publier" | "refuser" | "retirer") => void;
}) {
  return (
    <li className="rounded-3xl border border-charbon/10 bg-white px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{avis.author}</p>
          <p className="text-sm text-charbon/60">
            {avis.source} · {avis.date}
            {etoiles(avis.rating) ? ` · ${etoiles(avis.rating)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <button
              key={action.decision}
              type="button"
              disabled={envoi !== null}
              onClick={() => onDecision(avis.id, action.decision)}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${action.fort ? "bg-vert text-white" : "bg-ivoire"}`}
            >
              {envoi === `${avis.id}:${action.decision}` ? "…" : action.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm">{avis.text}</p>
    </li>
  );
}

export function AvisAdmin() {
  const [file, setFile] = useState<FileAvis>(vide);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState<string | null>(null);

  function charger() {
    return fetch("/api/admin/avis", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: Partial<FileAvis> & { message?: string }) => {
        if (!Array.isArray(corps.attente) || !Array.isArray(corps.publies) || !Array.isArray(corps.hors)) {
          setMessage(corps.message ?? "La file n'a pas pu être lue.");
          return;
        }
        setFile({ attente: corps.attente, publies: corps.publies, hors: corps.hors });
      })
      .catch(() => setMessage("La file n'a pas pu être lue."));
  }

  useEffect(() => {
    void charger();
  }, []);

  async function decider(id: string, decision: "publier" | "refuser" | "retirer") {
    // Après chaque décision, la file est relue pour refléter l’état réellement enregistré.
    setEnvoi(`${id}:${decision}`);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/avis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, decision }),
      });
      const corps = (await reponse.json()) as { message?: string };
      if (!reponse.ok) {
        setMessage(corps.message ?? "La décision n'a pas été enregistrée.");
        return;
      }
      setMessage(decision === "publier" ? "Publié. Le site public affiche cet avis." : decision === "refuser" ? "Refusé. Il ne paraît pas sur le site." : "Retiré du site public.");
      window.dispatchEvent(new Event("gamaus-avis"));
      await charger();
    } catch {
      setMessage("La décision n'a pas été enregistrée.");
    } finally {
      setEnvoi(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Avis clients</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">
          Les avis laissés sur le site attendent ici. Publier les affiche. Refuser ou retirer les enlève du site public.
        </p>
      </div>
      {message ? <p className="text-sm font-semibold">{message}</p> : null}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">À lire · {file.attente.length}</h2>
        {file.attente.length === 0 ? <p className="text-sm text-charbon/70">Aucun avis en attente.</p> : null}
        <ul className="space-y-3">
          {file.attente.map((avis) => (
            <CarteAvis
              key={avis.id}
              avis={avis}
              envoi={envoi}
              onDecision={(id, decision) => void decider(id, decision)}
              actions={[
                { decision: "publier", label: "Publier", fort: true },
                { decision: "refuser", label: "Refuser" },
              ]}
            />
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">Publiés · {file.publies.length}</h2>
        <ul className="space-y-3">
          {file.publies.map((avis) => (
            <CarteAvis
              key={avis.id}
              avis={avis}
              envoi={envoi}
              onDecision={(id, decision) => void decider(id, decision)}
              actions={[{ decision: "retirer", label: "Retirer" }]}
            />
          ))}
        </ul>
      </section>
      {file.hors.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold">Hors du site · {file.hors.length}</h2>
          <ul className="space-y-3">
            {file.hors.map((avis) => (
              <CarteAvis
                key={avis.id}
                avis={avis}
                envoi={envoi}
                onDecision={(id, decision) => void decider(id, decision)}
                actions={[{ decision: "publier", label: "Publier", fort: true }]}
              />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
