// Génère le HTML des pages publiques au moment du build. Ce fichier n'est pas servi en production.
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { Fournisseurs, RoutesSite } from "./App";
import { products } from "./donnees/plats";
import { metaCourante, reinitialiserMeta, type MetaPage } from "./outils/referencement";

const pages = [
  "/",
  "/carte",
  "/avis",
  "/fidelite",
  "/notre-histoire",
  "/restaurants",
  "/restaurants/aulnay-sous-bois",
  "/restaurants/drancy",
  "/restaurants/drancy/reserver",
  "/contact",
  "/mentions-legales",
  "/confidentialite",
  "/cookies",
  "/conditions-generales",
];

export function adresses() {
  return [...pages, ...products.map((product) => `/carte/${product.id}`)];
}

export function rendre(url: string): { html: string; meta: MetaPage } {
  reinitialiserMeta();
  const html = renderToString(
    <Fournisseurs>
      <MemoryRouter initialEntries={[url]}>
        <RoutesSite />
      </MemoryRouter>
    </Fournisseurs>,
  );
  return { html, meta: { ...metaCourante() } };
}
