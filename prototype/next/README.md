# Prototype Next.js de MyRecipes

La démo contient une recette originale et une photo générée pour le projet. Elle reprend la liste sur `/` et le format des liens existants sur `/recette/:slug`. Les données sont locales au prototype. Le build fonctionne sans variables Firebase ou Neon.

## Vérifier en local

Depuis `prototype/next` avec Node 24.

```sh
npm ci
npm run dev
npm run lint
npm run build
```

Le serveur de développement affiche son adresse, généralement `http://localhost:3000`.

## Déployer sur Netlify en test

Crée un site Netlify distinct pour cette démo et sélectionne la branche du prototype. Renseigne `prototype/next` comme **Base directory** pour utiliser le `netlify.toml` du prototype. Le fichier fixe Node 24, la commande `npm run build` et le dossier `.next`. L’adaptateur Netlify prend en charge le routage et `next/image`. [Configuration Netlify pour un dépôt avec plusieurs projets](https://docs.netlify.com/build/configure-builds/monorepos/#how-netlify-finds-your-configuration-files)

Vérifie la liste, l’accès direct à une fiche, la réponse 404 sur un slug inconnu et le chargement de la photo sur mobile. Le site familial continue d’utiliser la configuration Netlify à la racine du dépôt.
