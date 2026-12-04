# GAMAUS

Site du restaurant africain GAMAUS, à Aulnay-sous-Bois et à Drancy.

## Lancer le site

```bash
npm install
npm run dev
```

Le site s'ouvre ensuite sur http://localhost:5173/.

## Organisation

- `src/pages` : les pages (accueil, carte, panier, avis, contact, histoire)
- `src/composants` : les blocs réutilisés (navigation, accroche, panier, boutons)
- `src/donnees` : la carte, les adresses, les horaires et les avis
- `src/outils` : le format des prix, les horaires et le référencement
- `src/hooks` : le panier, la fidélité et la fiche d'un plat

Les prix, les horaires et les avis viennent des informations publiques du restaurant. La photo d'un plat se branche sur le champ `image`, dans `src/donnees/plats.ts`.

Ce dépôt contient le site public. Les commandes, le paiement et la fidélité seront branchés sur Delicity.

