# Vérifier en local

Utilise Node 24 depuis la racine du dépôt. Garde les identifiants réels hors du terminal de développement et des fichiers `.env*`. Le serveur d’essai configure ses propres services fictifs.

```sh
npm ci
npm run essai
```

Ouvre [le carnet d’essai](http://127.0.0.1:15371/connexion). Connecte-toi avec `admin@example.test` et le mot de passe fictif `recettes-locales`. Tu peux consulter les recettes, utiliser la liste de courses et essayer l’ajout, la modification et la suppression d’une recette avec photo. Les recettes et photos d’essai sont réinitialisées au redémarrage. La liste de courses reste stockée dans ton navigateur.

La commande lance une base PostgreSQL en mémoire et simule les services Auth et stockage sur la machine. Elle charge exclusivement les données fictives du dépôt. Les parcours navigateur tournent contre un essai séparé.

```sh
npx playwright install chromium
npm run test:e2e
```

Pour voir la démo sans services, lance `npm run dev` sans configuration Neon. Arrête ce serveur avant de construire l’application car les deux commandes utilisent `.next`. Pour vérifier une modification, lance ensuite les commandes suivantes.

```sh
npm run lint
npm test
npm run test:coverage
npm run build
```

Le serveur de développement affiche son adresse, généralement `http://localhost:3000`. La démo permet de voir les fiches. Pour tester le panier et l’administration, utilise `npm run essai`.

Avec la version récente de Node 24 utilisée en CI, `npm run test:coverage` exécute les tests Node et affiche les lignes non couvertes. La CI exige au moins 80 % des lignes, 85 % des branches et 90 % des fonctions sur les fichiers TypeScript de `catalog`, `editor`, `server`, `migration` et `db`, hors tests. Les fichiers jamais chargés comptent pour zéro ligne couverte. Les parcours Playwright vérifient séparément les pages, les actions serveur et les interactions du navigateur. Ils ne contribuent pas à ces pourcentages.

Panda CSS génère `styled-system` à l’installation. Le thème est défini dans `panda-theme.mjs`.

`npm test` applique le schéma à une instance PostgreSQL locale en mémoire avec PGlite. Les tests des dépôts utilisent Prisma 7 et son adaptateur Neon HTTP. Le transport est simulé en local et accepte uniquement l’URL fictive du jeu de test. Les parcours Playwright utilisent le même format de réponse SQL.

## Maintenance des dépendances

Chaque lundi, Dependabot recherche les mises à jour npm et GitHub Actions. Les versions mineures et correctives sont regroupées par écosystème, avec un groupe dédié à Prisma. Les PR nécessitent une revue et la CI. Aucune fusion automatique n’est configurée ici.

Vérifie régulièrement `npm outdated` et `npm audit`. Les changements majeurs de Prisma, TypeScript et `@types/node` sont à préparer manuellement. Garde les trois paquets Prisma sur la même version 7, les types Node alignés sur `.nvmrc` et TypeScript dans la plage prise en charge par `typescript-eslint`.

React Aria Components reste en 1.21.1. Avec les versions 1.22.1 et 1.23.0, le parcours Playwright d’ajout de recette ne parvient plus à sélectionner « carotte » au clic. Ces deux versions sont exclues des propositions de mise à jour. Pour la prochaine version, vérifier le clic, le clavier et la sélection sur mobile avant fusion.
