# MyRecipes

[![CI](https://github.com/cpatigny/my-recipes/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/cpatigny/my-recipes/actions/workflows/ci.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-417E38)
![Next.js 16](https://img.shields.io/badge/Next.js-16-111111)
![Prisma 7](https://img.shields.io/badge/Prisma-7-2D3748)

MyRecipes est un carnet familial de recettes. On peut rechercher un plat, ajuster les portions et regrouper les ingrédients de plusieurs recettes dans une liste de courses. Le catalogue est public. Un seul compte administrateur peut modifier les recettes, les photos et les référentiels.

## Essayer en local

Pour conserver tes modifications, utilise Node 24 et Docker Compose. Après `npm ci`, lance
`npm run local` puis ouvre [la connexion locale](http://127.0.0.1:15373/connexion).
Le compte fictif est indiqué ci-dessous. Le [guide de développement](docs/development.md)
détaille les services PostgreSQL et RustFS et leur isolation.

### Essai temporaire sans Docker

Avec Node 24 et npm, depuis la racine du dépôt, lance le serveur d’essai dans un terminal sans identifiants de production.

```sh
npm ci
npm run essai
```

Ouvre [le catalogue](http://127.0.0.1:15371/) ou [la connexion](http://127.0.0.1:15371/connexion). Utilise le compte fictif `admin@example.test` et le mot de passe `recettes-locales`. Aucune configuration Neon, Firebase ou Netlify n’est nécessaire. Le serveur réinitialise les données d’essai au redémarrage. Le panier reste dans le navigateur.

## Vérifier une modification

Dans un autre terminal, exécute les contrôles depuis la racine.

```sh
npm run lint
npm run test:coverage
npm run build
npx playwright install chromium
npm run test:e2e
```

Les tests Node couvrent les règles métier et les opérations sur les données. Playwright utilise un second environnement isolé sur le port 15372. La [CI](.github/workflows/ci.yml) vérifie les migrations sur PostgreSQL 17 et lance ces parcours avec Docker via `npm run test:integration`.

## Guides

| Besoin | Guide |
| --- | --- |
| Comprendre le parcours d’une requête et les choix techniques | [Architecture](docs/architecture.md) |
| Développer, mesurer la couverture et mettre à jour les dépendances | [Développement](docs/development.md) |
| Préparer une base vide, appliquer les migrations ou reprendre un export Firebase | [PostgreSQL et Prisma](docs/database.md) |
| Configurer le compte administrateur et comprendre les limites de requêtes | [Sécurité](docs/security.md) |
| Comprendre le cache, inventorier les photos et contrôler les fichiers inutilisés | [Stockage des images](docs/image-storage.md) |
| Sauvegarder le carnet et restaurer une copie isolée | [Sauvegarde et restauration](docs/backup-restore.md) |
| Configurer Netlify, tester une prévisualisation et revenir au déploiement précédent | [Déploiement](docs/deployment.md) |
| Diagnostiquer une connexion refusée, une image absente ou une erreur serveur | [Dépannage](docs/troubleshooting.md) |
