# Prototype Next.js de MyRecipes

La démo contient une recette originale et une photo générée pour le projet. Elle reprend la liste sur `/` et le format des liens existants sur `/recette/:slug`. Les données sont locales au prototype. Le build fonctionne sans variables Firebase ou Neon.

## Vérifier en local

Depuis `prototype/next` avec Node 24.

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
```

Le serveur de développement affiche son adresse, généralement `http://localhost:3000`.

## Données et photos

`npm test` applique le schéma à une instance PostgreSQL locale en mémoire avec PGlite. Les tests chargent `db/demo.sql` et vérifient la lecture des recettes, l’ordre des ingrédients et étapes, ainsi que la génération d’un lien temporaire pour une photo. Les pages affichent encore le jeu de démo statique.

Pour préparer l’intégration, utilise une base Neon de test vide et un bucket privé sur le même environnement. Applique une fois le schéma, puis charge les données fictives avec `psql` depuis `prototype/next`.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/001-recipes.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/demo.sql
```

Le dépôt de recettes côté serveur utilise `DATABASE_URL`. Le stockage utilise `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` et `NEON_PHOTO_BUCKET`. Garde ces variables côté serveur et utilise un identifiant Neon avec la permission `storage:read` pour la consultation. Pour le jeu de démo, l’objet correspondant est `recipes/demo-carottes/photo.webp`, à charger avec une clé d’écriture distincte. [Configuration des identifiants de stockage Neon](https://neon.com/docs/storage/authentication)

Les modules PostgreSQL et stockage pourront être appelés par les pages et actions serveur une fois les autorisations en place. Chaque lien de lecture reste valable deux minutes et doit être émis après une vérification d’accès à la recette. [Accès utilisateur aux fichiers Neon](https://neon.com/docs/storage/user-files)

## Déployer sur Netlify en test

Crée un site Netlify distinct pour cette démo et sélectionne la branche du prototype. Renseigne `prototype/next` comme **Base directory** pour utiliser le `netlify.toml` du prototype. Le fichier fixe Node 24, la commande `npm run build` et le dossier `.next`. L’adaptateur Netlify prend en charge le routage et `next/image`. [Configuration Netlify pour un dépôt avec plusieurs projets](https://docs.netlify.com/build/configure-builds/monorepos/#how-netlify-finds-your-configuration-files)

Vérifie la liste, l’accès direct à une fiche, la réponse 404 sur un slug inconnu et le chargement de la photo sur mobile. Le site familial continue d’utiliser la configuration Netlify à la racine du dépôt.
