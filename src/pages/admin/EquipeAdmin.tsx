// Gestion de l’équipe : comptes, rôles et périmètre d’accès aux restaurants.
import { useEffect, useState, type FormEvent } from "react";
import { spots } from "../../donnees/lieux";
import { rolesAdmin, type RoleAdmin, useSessionAdmin } from "./session";

type Compte = {
  id: string;
  email: string;
  nom: string;
  role: RoleAdmin;
  restaurants: string[] | null;
  actif: boolean;
};

const vide = { id: "", email: "", nom: "", motDePasse: "", role: "staff" as RoleAdmin, restaurants: [] as string[], actif: true };

export function EquipeAdmin() {
  const profil = useSessionAdmin();
  const [comptes, setComptes] = useState<Compte[]>([]);
  const [formulaire, setFormulaire] = useState(vide);
  const [ouvert, setOuvert] = useState(false);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const peutCreerProprietaire = profil.role === "owner";

  function charger() {
    return fetch("/api/admin/utilisateurs", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: { utilisateurs?: Compte[]; message?: string }) => {
        if (!Array.isArray(corps.utilisateurs)) {
          setMessage(corps.message ?? "Les comptes n'ont pas pu être lus.");
          return;
        }
        setComptes(corps.utilisateurs);
      })
      .catch(() => setMessage("Les comptes n'ont pas pu être lus."));
  }

  useEffect(() => {
    void charger();
  }, []);

  function ouvrirCreation() {
    setFormulaire(vide);
    setOuvert(true);
    setMessage("");
    setConfirmation(null);
  }

  function ouvrirModification(compte: Compte) {
    setFormulaire({
      id: compte.id,
      email: compte.email,
      nom: compte.nom,
      motDePasse: "",
      role: compte.role,
      restaurants: compte.restaurants ?? [],
      actif: compte.actif,
    });
    setOuvert(true);
    setMessage("");
    setConfirmation(null);
  }

  async function enregistrer(event: FormEvent) {
    event.preventDefault();
    // La présence d’un identifiant distingue la création de la modification.
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/utilisateurs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: formulaire.id ? "modifier" : "creer",
          id: formulaire.id || undefined,
          email: formulaire.email,
          nom: formulaire.nom,
          motDePasse: formulaire.motDePasse,
          role: formulaire.role,
          restaurants: formulaire.restaurants,
          actif: formulaire.actif,
        }),
      });
      const corps = (await reponse.json()) as { utilisateurs?: Compte[]; message?: string };
      if (!reponse.ok || !corps.utilisateurs) {
        setMessage(corps.message ?? "Le compte n'a pas été enregistré.");
        return;
      }
      setComptes(corps.utilisateurs);
      setOuvert(false);
      setFormulaire(vide);
      setMessage(formulaire.id ? "Compte modifié." : "Compte ajouté. Il peut entrer avec cet e-mail et ce mot de passe.");
    } catch {
      setMessage("Le compte n'a pas été enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer(id: string) {
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/utilisateurs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "supprimer", id }),
      });
      const corps = (await reponse.json()) as { utilisateurs?: Compte[]; message?: string };
      if (!reponse.ok || !corps.utilisateurs) {
        setMessage(corps.message ?? "Le compte n'a pas été retiré.");
        return;
      }
      setComptes(corps.utilisateurs);
      setConfirmation(null);
      setMessage("Compte retiré.");
    } catch {
      setMessage("Le compte n'a pas été retiré.");
    } finally {
      setEnvoi(false);
    }
  }

  function basculerRestaurant(id: string) {
    setFormulaire((actuel) => ({
      ...actuel,
      restaurants: actuel.restaurants.includes(id) ? actuel.restaurants.filter((item) => item !== id) : [...actuel.restaurants, id],
    }));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-extrabold">Utilisateurs et rôles</h1>
          <p className="mt-1 max-w-2xl text-sm text-charbon/70">Ajoute un compte, change son rôle ou retire-le. Le mot de passe ne s'affiche plus ensuite.</p>
        </div>
        <button type="button" onClick={ouvrirCreation} className="min-h-11 rounded-full bg-vert px-4 text-sm font-semibold text-white">
          Ajouter
        </button>
      </div>
      {message ? <p className="text-sm font-semibold">{message}</p> : null}
      {ouvert ? (
        <form onSubmit={(event) => void enregistrer(event)} className="space-y-4 rounded-3xl bg-white px-5 py-5">
          <p className="font-display text-2xl">{formulaire.id ? "Modifier le compte" : "Nouveau compte"}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Nom
              <input value={formulaire.nom} onChange={(event) => setFormulaire({ ...formulaire, nom: event.target.value })} required className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3" />
            </label>
            <label className="block text-sm font-semibold">
              E-mail
              <input type="email" value={formulaire.email} onChange={(event) => setFormulaire({ ...formulaire, email: event.target.value })} required className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3" />
            </label>
            <label className="block text-sm font-semibold">
              Mot de passe
              <input type="password" autoComplete="new-password" value={formulaire.motDePasse} minLength={formulaire.id ? undefined : 8} onChange={(event) => setFormulaire({ ...formulaire, motDePasse: event.target.value })} placeholder={formulaire.id ? "Laisser vide pour le garder" : ""} required={!formulaire.id} className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3" />
            </label>
            <label className="block text-sm font-semibold">
              Rôle
              <select value={formulaire.role} onChange={(event) => setFormulaire({ ...formulaire, role: event.target.value as RoleAdmin })} className="mt-2 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-3">
                {peutCreerProprietaire ? <option value="owner">Propriétaire</option> : null}
                <option value="admin">Administration</option>
                <option value="manager">Responsable</option>
                <option value="staff">Équipe</option>
              </select>
            </label>
          </div>
          {formulaire.role === "manager" || formulaire.role === "staff" ? (
            <fieldset>
              <legend className="text-sm font-semibold">Restaurants</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {spots.map((spot) => (
                  <label key={spot.id} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ivoire px-3 text-sm font-semibold">
                    <input type="checkbox" checked={formulaire.restaurants.includes(spot.id)} onChange={() => basculerRestaurant(spot.id)} />
                    {spot.city}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={formulaire.actif} onChange={(event) => setFormulaire({ ...formulaire, actif: event.target.checked })} />
            Compte actif
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={envoi} className="min-h-11 rounded-full bg-vert px-5 text-sm font-semibold text-white disabled:opacity-60">
              {envoi ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button type="button" onClick={() => setOuvert(false)} className="min-h-11 rounded-full bg-ivoire px-5 text-sm font-semibold">
              Retour
            </button>
          </div>
        </form>
      ) : null}
      <ul className="space-y-3">
        {comptes.map((compte) => {
          const protege = compte.role === "owner" && profil.role !== "owner";
          return (
            <li key={compte.id} className="rounded-3xl border border-charbon/10 bg-white px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{compte.nom}</p>
                  <p className="text-sm text-charbon/70">{compte.email} · {rolesAdmin[compte.role]} · {compte.actif ? "Actif" : "Inactif"}</p>
                  {compte.restaurants ? <p className="mt-1 text-sm">{compte.restaurants.map((id) => spots.find((spot) => spot.id === id)?.city ?? id).join(", ")}</p> : null}
                </div>
                {protege ? null : (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => ouvrirModification(compte)} className="min-h-10 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">
                      Modifier
                    </button>
                    {compte.email === profil.email ? null : confirmation === compte.id ? (
                      <button type="button" disabled={envoi} onClick={() => void supprimer(compte.id)} className="min-h-10 rounded-full bg-terracotta px-4 text-sm font-semibold text-white disabled:opacity-60">
                        Confirmer
                      </button>
                    ) : (
                      <button type="button" onClick={() => setConfirmation(compte.id)} className="min-h-10 rounded-full bg-ivoire px-4 text-sm font-semibold">
                        Supprimer
                      </button>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
