// Écrit une page HTML par adresse publique dans dist/. Node ne sert qu'à cette étape.
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projet = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(projet, "dist");
const sortie = path.join(projet, ".prerendu");

await build({
  root: projet,
  logLevel: "info",
  build: {
    ssr: path.join(projet, "src/prerendu.tsx"),
    outDir: sortie,
    emptyOutDir: true,
  },
});

const { adresses, rendre } = await import(pathToFileURL(path.join(sortie, "prerendu.js")).href);
const gabarit = fs.readFileSync(path.join(dist, "index.html"), "utf8");

if (!gabarit.includes('<div id="root"></div>')) {
  throw new Error("Le fichier dist/index.html ne contient pas de racine vide.");
}

fs.writeFileSync(path.join(dist, "application.html"), gabarit);

function attribut(valeur) {
  return valeur.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function texte(valeur) {
  return valeur.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
}

function appliquer(meta, htmlPage, noindex) {
  const url = `https://gamaus.fr${meta.path}`;
  let page = gabarit;
  page = page.replace(/<title>[\s\S]*?<\/title>/, `<title>${texte(meta.title)}</title>`);
  page = page.replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${attribut(meta.description)}" />`);
  page = page.replace(/<link\s+rel="canonical"[\s\S]*?\/>/, `<link rel="canonical" href="${attribut(url)}" />`);
  page = page.replace(/<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${attribut(meta.title)}" />`);
  page = page.replace(/<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${attribut(meta.description)}" />`);
  page = page.replace(/<meta\s+property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${attribut(url)}" />`);
  page = page.replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/, `<meta name="twitter:title" content="${attribut(meta.title)}" />`);
  page = page.replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/, `<meta name="twitter:description" content="${attribut(meta.description)}" />`);
  if (noindex) {
    page = page.replace(/<meta\s+name="robots"[\s\S]*?\/>/, `<meta name="robots" content="noindex, nofollow" />`);
  }
  if (page === gabarit) throw new Error(`Les balises de ${meta.path} n'ont pas été remplacées.`);
  return page.replace('<div id="root"></div>', `<div id="root">${htmlPage}</div>`);
}

function ecrire(url, contenu) {
  const fichier = url === "/" ? path.join(dist, "index.html") : path.join(dist, url.slice(1), "index.html");
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  fs.writeFileSync(fichier, contenu);
}

const liste = adresses();
for (const url of liste) {
  const { html, meta } = rendre(url);
  if (!html.includes("<h1")) throw new Error(`Aucun titre visible pour ${url}`);
  if (meta.path !== url) throw new Error(`Adresse canonique ${meta.path} pour ${url}`);
  ecrire(url, appliquer(meta, html, false));
}

const introuvable = rendre("/page-introuvable");
fs.writeFileSync(path.join(dist, "404.html"), appliquer(introuvable.meta, introuvable.html, true));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${liste.map((url) => `  <url><loc>https://gamaus.fr${url}</loc></url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(dist, "sitemap.xml"), sitemap);
fs.writeFileSync(path.join(projet, "public", "sitemap.xml"), sitemap);
console.log(`${liste.length} pages pré-rendues`);
