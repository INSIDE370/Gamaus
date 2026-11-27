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

## Commandes

La livraison, le click & collect et le sur place s'enregistrent par `POST /api/commande`. Le prix est recalculé sur le serveur. En espèces, la commande arrive au statut `recue` et n'est pas marquée payée. Le récapitulatif se rouvre sur `/facture/` suivi de l'identifiant de commande.

`POST /api/paiement/session` ouvre Stripe Checkout pour le click & collect et le sur place. La commande est d'abord enregistrée en attente. Elle n'est marquée payée qu'après vérification du montant, de la devise et de l'identifiant auprès de Stripe, par le webhook ou par la lecture de la session. Le retour sur la page de succès ne suffit pas.

Variables, dans `.env` en local et dans les variables Netlify en ligne :

- `STRIPE_SECRET_KEY` : clé secrète de test (`sk_test_…`), jamais dans le navigateur
- `STRIPE_WEBHOOK_SECRET` : secret de signature (`whsec_…`)
- `SITE_URL` : `http://localhost:5173` en local, `https://gamaus-restaurant.netlify.app` en ligne

Le webhook en ligne est `https://gamaus-restaurant.netlify.app/api/paiement/webhook`, événement `checkout.session.completed`. En local : `stripe listen --forward-to localhost:5173/api/paiement/webhook`.

En local, les commandes, les comptes d'administration, les réglages et les créneaux sont dans la base SQLite `.donnees/gamaus.db`. Au premier démarrage, les anciens fichiers `.commandes/`, `.admin/` et `.service/` y sont copiés s'ils existent. Sur Netlify, elles restent dans le stockage Blobs du site, magasin `commandes`, tant qu'aucune base distante n'est branchée.

L'écran cuisine est sur `/cuisine`. Il n'est pas dans le menu. Le code est la variable `CUISINE_CODE` : fichier `.env` en local, variable d'environnement sur Netlify. Il ne se publie pas dans le site. La cuisine peut passer une commande en préparation, prête, remise ou annulée. Le paiement ne se change pas là.

L'administration est sur `/admin`. Elle lit les mêmes commandes. Le premier compte propriétaire est créé à la première connexion si ces variables existent :

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD` : au moins 8 caractères, jamais dans le code
- `ADMIN_SECRET` : au moins 16 caractères, sert à signer la session

Les rubriques sans donnée serveur affichent qu'elles ne sont pas encore branchées.

La livraison n'ajoute aucun frais tant que le mode, dans l'administration, reste « aucun frais ». Les zones, les paliers de distance et les créneaux se règlent ensuite dans `/admin/livraison`. La distance routière utilise OpenRouteService si `CARTE_API_CLE` est présente. Uber Direct reste fermé sans `UBER_CLIENT_ID`, `UBER_CLIENT_SECRET` et `UBER_CUSTOMER_ID`. Aucun e-mail ni SMS n'est envoyé tant qu'un fournisseur n'est pas branché.

