// Administration de la carte : modification des produits, prix et catégories publiés.
import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import { categories } from "../../donnees/categories";
import { products } from "../../donnees/plats";
import { dishImage } from "../../donnees/visuels";
import type { Category, Product } from "../../modeles";
import { formatPrice } from "../../outils/prix";

function prix(valeur: number | undefined) {
  return valeur == null ? "—" : formatPrice(valeur);
}

function afficher(valeur: number | undefined) {
  return valeur == null ? "" : valeur.toFixed(2).replace(".", ",");
}

export function ProduitsAdmin() {
  const [rubriques, setRubriques] = useState<Category[]>(categories);
  const [produits, setProduits] = useState<Product[]>(products);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [categorie, setCategorie] = useState(categories[0]?.id ?? "");
  const [livraison, setLivraison] = useState("");
  const [emporter, setEmporter] = useState("");
  const [surPlace, setSurPlace] = useState("");
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const nomCategorie = new Map(rubriques.map((item) => [item.id, item.name]));

  useEffect(() => {
    void fetch("/api/admin/carte", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: { produits?: Product[]; categories?: Category[] }) => {
        if (Array.isArray(corps.categories) && corps.categories.length > 0) setRubriques(corps.categories);
        if (Array.isArray(corps.produits) && corps.produits.length > 0) setProduits(corps.produits);
      })
      .catch(() => setMessage("La carte n'a pas pu être lue."));
  }, []);

  function modifier(produit: Product) {
    setOuvert(produit.id);
    setNom(produit.name);
    setDescription(produit.description);
    setCategorie(produit.category);
    setLivraison(afficher(produit.price));
    setEmporter(afficher(produit.pricePickup));
    setSurPlace(afficher(produit.priceOnsite));
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function enregistrer(event: FormEvent) {
    event.preventDefault();
    if (!ouvert) return;
    // L’enregistrement serveur devient la nouvelle référence pour la carte publique.
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/carte", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: ouvert,
          nom,
          description,
          categorie,
          prix: livraison,
          prixEmporter: emporter.trim() === "" ? null : emporter,
          prixSurPlace: surPlace.trim() === "" ? null : surPlace,
        }),
      });
      const corps = (await reponse.json()) as { produit?: Product; message?: string };
      if (!reponse.ok || !corps.produit) {
        setMessage(corps.message ?? "Le plat n'a pas été enregistré.");
        return;
      }
      setProduits((liste) => liste.map((item) => (item.id === corps.produit?.id ? corps.produit : item)));
      setMessage("Enregistré. Le site public affiche ce plat.");
      window.dispatchEvent(new Event("gamaus-carte"));
    } catch {
      setMessage("Le plat n'a pas été enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  const choisi = produits.find((produit) => produit.id === ouvert);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Produits et menu</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Modifie un plat. Le site public et le paiement prennent le nouveau prix.</p>
      </div>
      {choisi ? (
        <form onSubmit={(event) => void enregistrer(event)} className="space-y-4 rounded-3xl bg-white px-5 py-5">
          <div className="flex items-start gap-3">
            <img src={dishImage(choisi)} alt="" className={`h-16 w-16 shrink-0 rounded-2xl ${choisi.category === "boissons" ? "bg-ivoire object-contain p-1.5" : "object-cover"}`} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-charbon/60">Modifier</p>
              <p className="font-display text-2xl font-extrabold leading-tight">{choisi.name}</p>
            </div>
          </div>
          <label className="block text-sm font-semibold">
            Nom
            <input value={nom} onChange={(event) => setNom(event.target.value)} className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
          </label>
          <label className="block text-sm font-semibold">
            Catégorie
            <select value={categorie} onChange={(event) => setCategorie(event.target.value)} className="mt-2 block w-full rounded-xl border border-charbon/15 bg-white px-3 py-3 text-base">
              {rubriques.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Texte sur la carte
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="mt-2 block w-full resize-none rounded-xl border border-charbon/15 px-3 py-3 text-base" />
          </label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-semibold">
              Livraison
              <input inputMode="decimal" value={livraison} onChange={(event) => setLivraison(event.target.value)} className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
            </label>
            <label className="block text-sm font-semibold">
              À emporter
              <input inputMode="decimal" value={emporter} onChange={(event) => setEmporter(event.target.value)} placeholder="Livraison seulement" className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
            </label>
            <label className="block text-sm font-semibold">
              Sur place
              <input inputMode="decimal" value={surPlace} onChange={(event) => setSurPlace(event.target.value)} placeholder="Suit l'emporter" className="mt-2 block w-full rounded-xl border border-charbon/15 px-3 py-3 text-base" />
            </label>
          </div>
          <p className="text-sm leading-relaxed text-charbon/65">Un prix vide à emporter laisse le plat en livraison seulement. Un sur place vide suit le prix à emporter.</p>
          {message ? <p className="text-sm font-semibold">{message}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={envoi} className="min-h-11 rounded-full bg-vert px-5 text-sm font-semibold text-white disabled:opacity-60">
              {envoi ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button type="button" onClick={() => { setOuvert(null); setMessage(""); }} className="min-h-11 rounded-full bg-ivoire px-5 text-sm font-semibold">
              Retour
            </button>
          </div>
        </form>
      ) : (
        <>
          {message ? <p className="text-sm font-semibold">{message}</p> : null}
          <div className="space-y-8">
            {rubriques.map((rubrique) => {
              const plats = produits.filter((produit) => produit.category === rubrique.id);
              if (plats.length === 0) return null;
              return (
                <section key={rubrique.id} className="space-y-3">
                  <h2 className="font-display text-2xl font-extrabold">{rubrique.name}</h2>
                  <ul className="grid gap-3 lg:grid-cols-2">
                    {plats.map((produit) => (
                      <li key={produit.id} className="flex gap-3 rounded-3xl border border-charbon/10 bg-white p-3">
                        <img src={dishImage(produit)} alt="" className={`h-24 w-24 shrink-0 rounded-2xl ${produit.category === "boissons" ? "bg-ivoire object-contain p-2" : "object-cover"}`} />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-display text-xl font-bold leading-tight">{produit.name}</p>
                              <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-charbon/50">{nomCategorie.get(produit.category) ?? produit.category}</p>
                            </div>
                            <button type="button" onClick={() => modifier(produit)} className="min-h-10 shrink-0 rounded-full bg-charbon px-4 text-sm font-semibold text-ivoire">
                              Modifier
                            </button>
                          </div>
                          {produit.description ? <p className="mt-2 line-clamp-2 text-sm text-charbon/70">{produit.description}</p> : null}
                          <p className="mt-auto pt-3 text-sm">
                            <span className="font-semibold">{prix(produit.price)}</span> livraison
                            <span className="px-2 text-charbon/30">·</span>
                            <span className="font-semibold">{prix(produit.pricePickup)}</span> à emporter
                            <span className="px-2 text-charbon/30">·</span>
                            <span className="font-semibold">{prix(produit.priceOnsite)}</span> sur place
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function deplacer(liste: Category[], depuis: number, vers: number) {
  if (depuis === vers || vers < 0 || vers >= liste.length) return liste;
  const suite = [...liste];
  const [element] = suite.splice(depuis, 1);
  suite.splice(vers, 0, element);
  return suite;
}

export function CategoriesAdmin() {
  const [ordre, setOrdre] = useState<Category[]>(categories);
  const [compte, setCompte] = useState<Map<string, number>>(() => new Map());
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const origine = useRef<number | null>(null);
  const depart = useRef("");
  const enregistre = useRef<Category[]>(categories);
  const ordreRef = useRef(ordre);
  const lignes = useRef<Array<HTMLLIElement | null>>([]);
  ordreRef.current = ordre;

  useEffect(() => {
    void fetch("/api/admin/carte", { cache: "no-store" })
      .then((reponse) => reponse.json())
      .then((corps: { categories?: Category[]; produits?: Product[] }) => {
        if (Array.isArray(corps.categories) && corps.categories.length > 0) {
          setOrdre(corps.categories);
          enregistre.current = corps.categories;
          ordreRef.current = corps.categories;
        }
        if (Array.isArray(corps.produits)) {
          const nombres = new Map<string, number>();
          for (const produit of corps.produits) nombres.set(produit.category, (nombres.get(produit.category) ?? 0) + 1);
          setCompte(nombres);
        }
      })
      .catch(() => setMessage("Les catégories n'ont pas pu être lues."));
  }, []);

  async function publier(suite: Category[]) {
    const avant = enregistre.current;
    setOrdre(suite);
    ordreRef.current = suite;
    setEnvoi(true);
    setMessage("");
    try {
      const reponse = await fetch("/api/admin/carte", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ordre: suite.map((categorie) => categorie.id) }),
      });
      const corps = (await reponse.json()) as { categories?: Category[]; message?: string };
      if (!reponse.ok || !Array.isArray(corps.categories)) {
        setOrdre(avant);
        ordreRef.current = avant;
        setMessage(corps.message ?? "L'ordre n'a pas été enregistré.");
        return;
      }
      enregistre.current = corps.categories;
      setOrdre(corps.categories);
      ordreRef.current = corps.categories;
      setMessage("Enregistré. La carte publique suit cet ordre.");
      window.dispatchEvent(new Event("gamaus-carte"));
    } catch {
      setOrdre(avant);
      ordreRef.current = avant;
      setMessage("L'ordre n'a pas été enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  function commencer(event: ReactPointerEvent<HTMLButtonElement>, index: number) {
    event.currentTarget.setPointerCapture(event.pointerId);
    origine.current = index;
    depart.current = ordreRef.current.map((categorie) => categorie.id).join("|");
  }

  function bouger(event: ReactPointerEvent<HTMLButtonElement>) {
    if (origine.current == null) return;
    let meilleur = origine.current;
    let distance = Number.POSITIVE_INFINITY;
    lignes.current.forEach((ligne, index) => {
      if (!ligne) return;
      const rect = ligne.getBoundingClientRect();
      const ecart = Math.abs(event.clientY - (rect.top + rect.height / 2));
      if (ecart < distance) {
        distance = ecart;
        meilleur = index;
      }
    });
    if (meilleur === origine.current) return;
    const suite = deplacer(ordreRef.current, origine.current, meilleur);
    origine.current = meilleur;
    ordreRef.current = suite;
    setOrdre(suite);
  }

  function finir() {
    if (origine.current == null) return;
    origine.current = null;
    const maintenant = ordreRef.current.map((categorie) => categorie.id).join("|");
    if (maintenant !== depart.current) void publier(ordreRef.current);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold">Catégories</h1>
        <p className="mt-1 max-w-2xl text-sm text-charbon/70">Glisse une ligne, ou utilise les flèches. La carte publique affiche les sections dans cet ordre.</p>
      </div>
      {message ? <p className="text-sm font-semibold" aria-live="polite">{message}</p> : null}
      <ul className="grid gap-3">
        {ordre.map((categorie, index) => {
          const nombre = compte.get(categorie.id) ?? products.filter((produit) => produit.category === categorie.id).length;
          return (
            <li
              key={categorie.id}
              ref={(element) => { lignes.current[index] = element; }}
              className="flex items-center gap-3 rounded-3xl border border-charbon/10 bg-white px-3 py-3 sm:px-4"
            >
              <button
                type="button"
                aria-label={`Déplacer ${categorie.name}`}
                className="inline-flex h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-2xl bg-ivoire text-lg text-charbon active:cursor-grabbing"
                onPointerDown={(event) => commencer(event, index)}
                onPointerMove={bouger}
                onPointerUp={finir}
                onPointerCancel={finir}
              >
                ⋮⋮
              </button>
              <span className="min-w-0 flex-1 font-semibold">{categorie.name}</span>
              <span className="text-sm text-charbon/70">{nombre} plat{nombre > 1 ? "s" : ""}</span>
              <button
                type="button"
                aria-label={`Monter ${categorie.name}`}
                disabled={index === 0 || envoi}
                onClick={() => void publier(deplacer(ordre, index, index - 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-ivoire text-sm font-semibold disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Descendre ${categorie.name}`}
                disabled={index === ordre.length - 1 || envoi}
                onClick={() => void publier(deplacer(ordre, index, index + 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-ivoire text-sm font-semibold disabled:opacity-30"
              >
                ↓
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
