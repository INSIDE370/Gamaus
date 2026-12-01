import type { VueFacture } from "./calculCommande";
import { formatPrice } from "./prix";
import { texteReglement } from "./reglementTexte";

// Génération PDF sans dépendance externe : le document est assemblé directement
// avec les primitives PDF pour rester téléchargeable depuis le navigateur.
const modes = {
  livraison: "Livraison",
  emporter: "Click & collect",
  surplace: "Sur place",
} as const;

const INK = { r: 0.078, g: 0.051, b: 0.031 };
const PAPER = { r: 0.961, g: 0.914, b: 0.831 };
const PAPER2 = { r: 0.925, g: 0.863, b: 0.749 };
const FIRE = { r: 1, g: 0.29, b: 0.11 };
const SUN = { r: 1, g: 0.765, b: 0.122 };
const LEAF = { r: 0.055, g: 0.42, b: 0.231 };

type Rgb = { r: number; g: number; b: number };

function dateFacture(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

function reglement(facture: VueFacture) {
  return texteReglement(facture).replace(/[•·]/g, ".").replace(/…/g, "...");
}

function octet(caractere: string) {
  const connu: Record<string, number> = {
    "€": 128,
    À: 192,
    Â: 194,
    Ç: 199,
    È: 200,
    É: 201,
    Ê: 202,
    Ë: 203,
    Î: 206,
    Ï: 207,
    Ô: 212,
    Ù: 217,
    Û: 219,
    Ü: 220,
    à: 224,
    â: 226,
    ç: 231,
    è: 232,
    é: 233,
    ê: 234,
    ë: 235,
    î: 238,
    ï: 239,
    ô: 244,
    ù: 249,
    û: 251,
    ü: 252,
  };
  return connu[caractere] ?? caractere.charCodeAt(0);
}

function echapper(valeur: string) {
  // Les polices standard du PDF utilisent WinAnsi. On simplifie donc les glyphes
  // absents et on protège les caractères réservés des chaînes PDF.
  const propre = valeur
    .replace(/\u202f|\u00a0/g, " ")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .replace(/[•·●]/g, ".")
    .replace(/…/g, "...")
    .replace(/—|–/g, "-")
    .replace(/→/g, "->");
  let texte = "";
  for (const caractere of propre) {
    const code = octet(caractere);
    if (code === 40 || code === 41 || code === 92) texte += `\\${String.fromCharCode(code)}`;
    else if (code >= 32 && code <= 255) texte += String.fromCharCode(code);
    else texte += ".";
  }
  return texte;
}

function couper(valeur: string, largeur: number) {
  const mots = valeur.split(" ");
  const lignes: string[] = [];
  let courante = "";
  for (const mot of mots) {
    const suivant = courante ? `${courante} ${mot}` : mot;
    if (suivant.length > largeur && courante) {
      lignes.push(courante);
      courante = mot;
    } else {
      courante = suivant;
    }
  }
  if (courante) lignes.push(courante);
  return lignes.length > 0 ? lignes : [""];
}

function rgb(c: Rgb) {
  return `${c.r.toFixed(3)} ${c.g.toFixed(3)} ${c.b.toFixed(3)}`;
}

export type LogoFacture = { width: number; height: number; rgb: Uint8Array };

export function octetsFacture(facture: VueFacture, logo?: LogoFacture | null) {
  const pages: string[] = [];
  let morceaux: string[] = [];
  let y = 842;
  const gauche = 40;
  const droite = 555;
  const largeur = droite - gauche;

  function page() {
    // Chaque changement de page clôt le flux courant puis recrée le fond papier.
    if (morceaux.length > 0) pages.push(morceaux.join("\n"));
    morceaux = [];
    y = 800;
    fondPage();
  }

  function fondPage() {
    morceaux.push(`${rgb(PAPER)} rg\n0 0 595 842 re\nf`);
  }

  function rect(x: number, bas: number, w: number, h: number, fill?: Rgb, stroke?: Rgb, epaisseur = 2) {
    const ops: string[] = [];
    if (fill) ops.push(`${rgb(fill)} rg`);
    if (stroke) ops.push(`${epaisseur} w`, `${rgb(stroke)} RG`);
    ops.push(`${x.toFixed(1)} ${bas.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re`);
    if (fill && stroke) ops.push("B");
    else if (fill) ops.push("f");
    else ops.push("S");
    morceaux.push(ops.join("\n"));
  }

  function ombre(x: number, bas: number, w: number, h: number) {
    rect(x + 4, bas - 4, w, h, INK);
  }

  function largeurTexte(contenu: string, taille: number, gras: boolean) {
    const propre = echapper(contenu);
    let unites = 0;
    for (const car of propre) {
      if (car === " " || car === ".") unites += 0.28;
      else if (car === "," || car === "|" || car === "-" || car === ":") unites += 0.33;
      else if (car === "€" || car === "W" || car === "M" || car === "m" || car === "w") unites += 0.85;
      else if (car >= "0" && car <= "9") unites += 0.56;
      else if (car === car.toUpperCase()) unites += gras ? 0.72 : 0.66;
      else unites += gras ? 0.58 : 0.52;
    }
    return unites * taille;
  }

  function texte(contenu: string, x: number, bas: number, taille: number, gras: boolean, couleur: Rgb) {
    const police = gras ? "F2" : "F1";
    morceaux.push(
      `${rgb(couleur)} rg\nBT /${police} ${taille} Tf 1 0 0 1 ${x.toFixed(1)} ${bas.toFixed(1)} Tm (${echapper(contenu)}) Tj ET`,
    );
  }

  function texteDroit(contenu: string, bas: number, taille: number, gras: boolean, couleur: Rgb, limite = droite - 16) {
    const x = Math.max(gauche + 80, limite - largeurTexte(contenu, taille, gras));
    texte(contenu, x, bas, taille, gras, couleur);
  }

  function ligneWrap(contenu: string, taille: number, gras: boolean, couleur: Rgb, maxChars: number, basDepart: number) {
    const lignes = couper(contenu, maxChars);
    let bas = basDepart;
    for (const morceau of lignes) {
      if (bas < 56) {
        page();
        bas = y - 24;
      }
      texte(morceau, gauche + 14, bas, taille, gras, couleur);
      bas -= taille + 5;
    }
    return bas;
  }

  // --- En-tête ---
  fondPage();
  rect(0, 742, 595, 100, INK);
  rect(0, 734, 595, 8, FIRE);

  if (logo) {
    morceaux.push("q\n56 0 0 56 48 762 cm\n/Im1 Do\nQ");
    texte("GAMAUS", 118, 798, 26, true, PAPER);
    texte(".", 118 + largeurTexte("GAMAUS", 26, true), 798, 26, true, FIRE);
  } else {
    texte("GAMAUS", gauche + 8, 798, 28, true, PAPER);
    texte(".", gauche + 8 + largeurTexte("GAMAUS", 28, true), 798, 28, true, FIRE);
  }
  texte("FACTURE", logo ? 118 : gauche + 8, 772, 11, true, SUN);
  texte(facture.numero, logo ? 118 : gauche + 8, 754, 12, true, PAPER);
  texteDroit(dateFacture(facture.creeLe), 772, 10, false, PAPER2);

  y = 710;

  // --- Bloc infos (hauteur calculée avant dessin) ---
  const modeLigne = `${modes[facture.fulfillment]}  |  ${reglement(facture)}`;
  const client = facture.adresse
    ? `${facture.nom}  |  ${facture.telephone}  |  ${facture.adresse}`
    : `${facture.nom}  |  ${facture.telephone}`;
  const metaLignes =
    1 +
    couper(facture.restaurant, 68).length +
    1 +
    couper(modeLigne, 68).length +
    1 +
    couper(client, 68).length;
  const metaH = 22 + metaLignes * 16 + 28;
  const metaHaut = y;
  const metaBas = y - metaH;
  ombre(gauche, metaBas, largeur, metaH);
  rect(gauche, metaBas, largeur, metaH, PAPER, INK, 2.5);

  texte("RESTAURANT", gauche + 14, metaHaut - 18, 8, true, FIRE);
  y = ligneWrap(facture.restaurant, 11, true, INK, 68, metaHaut - 34);

  y -= 6;
  texte("COMMANDE", gauche + 14, y, 8, true, FIRE);
  y = ligneWrap(modeLigne, 10, false, INK, 68, y - 16);

  y -= 6;
  texte("CLIENT", gauche + 14, y, 8, true, FIRE);
  y = ligneWrap(client, 10, false, INK, 68, y - 16);
  y = metaBas - 16;

  // --- Table ---
  const tableTop = y;
  rect(gauche, tableTop - 28, largeur, 28, INK);
  texte("PLAT", gauche + 14, tableTop - 19, 11, true, PAPER);
  texteDroit("PRIX", tableTop - 19, 11, true, PAPER);
  y = tableTop - 40;

  for (const item of facture.lines) {
    const detail = item.options.length > 0 ? ` (${item.options.join(", ")})` : "";
    const libelle = `${item.quantity} x ${item.nom}${detail}`;
    const prix = formatPrice(item.prixUnitaire * item.quantity);
    const lignes = couper(libelle, 52);
    const hauteur = Math.max(24, lignes.length * 14 + 10);
    if (y - hauteur < 120) page();

    rect(gauche, y - hauteur + 4, largeur, hauteur, undefined, PAPER2, 1);
    lignes.forEach((morceau, index) => {
      texte(morceau, gauche + 14, y - 12 - index * 13, 10, false, INK);
    });
    texteDroit(prix, y - 12, 10, true, INK);
    y -= hauteur;
  }

  y -= 10;

  // --- Totaux ---
  const totaux: { label: string; valeur: string }[] = [
    { label: "Sous-total", valeur: formatPrice(facture.sousTotal) },
  ];
  if (facture.remise > 0) totaux.push({ label: "Remise click & collect", valeur: `-${formatPrice(facture.remise)}` });
  if ((facture.fraisPaiement ?? 0) > 0) {
    totaux.push({ label: "Frais de paiement en ligne", valeur: formatPrice(facture.fraisPaiement ?? 0) });
  }

  const blocH = 28 + totaux.length * 20 + 44;
  if (y - blocH < 70) page();

  ombre(gauche, y - blocH, largeur, blocH);
  rect(gauche, y - blocH, largeur, blocH, PAPER, INK, 2.5);

  let ty = y - 22;
  for (const ligneTot of totaux) {
    texte(ligneTot.label, gauche + 14, ty, 10, false, INK);
    texteDroit(ligneTot.valeur, ty, 10, true, INK);
    ty -= 20;
  }

  const bandeX = gauche + 10;
  const bandeW = largeur - 20;
  const bandeBas = y - blocH + 10;
  rect(bandeX, bandeBas, bandeW, 30, SUN, INK, 2);
  texte("TOTAL", bandeX + 12, bandeBas + 10, 13, true, INK);
  texteDroit(formatPrice(facture.total), bandeBas + 10, 13, true, INK, bandeX + bandeW - 12);
  y = y - blocH - 16;

  // --- Pied ---
  if (y < 90) page();
  rect(gauche, y - 36, largeur, 36, facture.payee ? LEAF : FIRE);
  const pied = reglement(facture);
  const piedCoupe = couper(pied, 70)[0] ?? pied;
  texte(piedCoupe, gauche + 14, y - 22, 10, true, PAPER);

  y -= 52;
  if (facture.fulfillment === "livraison") {
    const note =
      (facture.fraisLivraison ?? 0) > 0
        ? `Frais de course : ${formatPrice(facture.fraisLivraison ?? 0)}`
        : "Ce total est le tarif livraison des plats. Les frais de course ne sont pas ajoutes.";
    y = ligneWrap(note, 9, false, INK, 80, y);
    y -= 8;
  }

  texte("Merci. Les saveurs de l'Afrique, reinventees au charbon.", gauche + 14, Math.max(36, y), 9, false, FIRE);
  texteDroit("GAMAUS - gamaus.fr", 28, 8, true, INK);

  if (morceaux.length > 0) pages.push(morceaux.join("\n"));

  // Le catalogue, les pages, les flux, les polices et l'image sont écrits à la main.
  // Les offsets calculés ensuite alimentent la table xref attendue par les lecteurs PDF.
  const objets: string[] = [];
  const enfants = pages.map((_, index) => `${3 + index * 2} 0 R`).join(" ");
  objets.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n");
  objets.push(`2 0 obj << /Type /Pages /Kids [${enfants}] /Count ${pages.length} >> endobj\n`);
  pages.forEach((contenu, index) => {
    const pageId = 3 + index * 2;
    const fluxId = pageId + 1;
    const policeBase = 3 + pages.length * 2;
    const image = logo ? ` /XObject << /Im1 ${policeBase + 2} 0 R >>` : "";
    objets.push(
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${fluxId} 0 R /Resources << /Font << /F1 ${policeBase} 0 R /F2 ${policeBase + 1} 0 R >>${image} >> >> endobj\n`,
    );
    objets.push(`${fluxId} 0 obj << /Length ${contenu.length} >> stream\n${contenu}\nendstream endobj\n`);
  });
  const police = 3 + pages.length * 2;
  objets.push(`${police} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj\n`);
  objets.push(`${police + 1} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> endobj\n`);
  if (logo) {
    const pixels = latin1(logo.rgb);
    objets.push(
      `${police + 2} 0 obj << /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length ${logo.rgb.length + 1} >> stream\n${pixels}\nendstream endobj\n`,
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const objet of objets) {
    offsets.push(pdf.length);
    pdf += objet;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n`;
  pdf += "0000000000 65535 f \n";
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  const octets = new Uint8Array(pdf.length);
  for (let index = 0; index < pdf.length; index += 1) octets[index] = pdf.charCodeAt(index) & 255;
  return octets;
}

function latin1(octets: Uint8Array) {
  const morceaux: string[] = [];
  for (let index = 0; index < octets.length; index += 8192) {
    morceaux.push(String.fromCharCode(...octets.subarray(index, index + 8192)));
  }
  return morceaux.join("");
}

async function chargerLogo(): Promise<LogoFacture | null> {
  try {
    // Le logo est aplati sur le fond de la facture avant conversion en RVB :
    // le format d'image PDF utilisé ici ne gère pas de canal alpha.
    const reponse = await fetch("/logo-gamaus.png");
    if (!reponse.ok) return null;
    const image = await createImageBitmap(await reponse.blob());
    const taille = 96;
    const toile = document.createElement("canvas");
    toile.width = taille;
    toile.height = taille;
    const crayon = toile.getContext("2d");
    if (!crayon) return null;
    crayon.fillStyle = "#f5e9d4";
    crayon.fillRect(0, 0, taille, taille);
    crayon.beginPath();
    crayon.arc(taille / 2, taille / 2, taille / 2, 0, Math.PI * 2);
    crayon.closePath();
    crayon.clip();
    crayon.drawImage(image, 0, 0, taille, taille);
    const pixels = crayon.getImageData(0, 0, taille, taille).data;
    const rgbPixels = new Uint8Array(taille * taille * 3);
    for (let source = 0, cible = 0; source < pixels.length; source += 4, cible += 3) {
      const alpha = pixels[source + 3] / 255;
      rgbPixels[cible] = Math.round(pixels[source] * alpha + 245 * (1 - alpha));
      rgbPixels[cible + 1] = Math.round(pixels[source + 1] * alpha + 233 * (1 - alpha));
      rgbPixels[cible + 2] = Math.round(pixels[source + 2] * alpha + 212 * (1 - alpha));
    }
    return { width: taille, height: taille, rgb: rgbPixels };
  } catch {
    return null;
  }
}

export async function telechargerFacture(facture: VueFacture) {
  const fichier = new Blob([octetsFacture(facture, await chargerLogo())], { type: "application/pdf" });
  const url = URL.createObjectURL(fichier);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = `${facture.numero}.pdf`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  URL.revokeObjectURL(url);
}
