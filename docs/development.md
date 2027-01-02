# Vérifier en local

## Développement persistant avec Docker Compose

Depuis la racine avec Node 24, Docker local et Compose v2, lance `npm ci` après le clonage, puis
`npm run local`. Cette commande démarre les services, applique les migrations Prisma et initialise
un catalogue vide avec deux recettes. Connecte-toi sur [le port 15373](http://127.0.0.1:15373/connexion)
avec `admin@example.test` et `recettes-locales`. Modifie « Carottes rôties au tahini » pour tester le tri.

| Usage | PostgreSQL 17 | RustFS (API S3) | Conservation |
| --- | --- | --- | --- |
| Manuel | my_recipes_dev, 15432 | recipes-dev, 19000 | Volumes Docker |
| Playwright | my_recipes_test, 15433 | recipes-test, 19002 | Mémoire temporaire |

Les services écoutent sur 127.0.0.1. Les identifiants locaux sont publics et réservés au développement.
Le lanceur simule Neon Auth. Il intercepte le transport HTTP de Prisma Neon et exécute les requêtes
sur PostgreSQL avec pg. Les cibles fixes dans [local.mjs](../rehearsal/local.mjs) ignorent les URL de
production. Aucun fichier .env requis. Ne configure pas de secrets réels pour ce mode.

### Sessions locales

Le formulaire appelle le SDK Neon Auth comme en production. Le lanceur intercepte les appels
à `auth.example.test` et simule la connexion, la lecture de session et la déconnexion.
Le serveur Better Auth hébergé par Neon ne reçoit aucun de ces appels. Utilise uniquement
le compte fictif local. L'application vérifie toujours l'identifiant de l'administrateur.

En mode Docker, le navigateur conserve un cookie HttpOnly et PostgreSQL enregistre une empreinte
du jeton dans `rehearsal.sessions`. Les sessions survivent au redémarrage de Next.js et aux
redémarrages des conteneurs de développement avec leurs volumes. La déconnexion supprime la ligne.
La durée est de 24 heures à partir de la connexion. Pour la changer, définis par exemple
`$env:MYRECIPES_LOCAL_SESSION_HOURS = "48"` dans PowerShell avant de lancer `npm run local`
(1 à 720 heures). Le réglage s'applique aux nouvelles connexions. Les sessions sont exclues des
sauvegardes du catalogue. Le mode temporaire `npm run essai` conserve ses sessions en mémoire.

- `npm run docker:up` démarre les quatre services. `npm run db:migrate:dev` et `npm run db:seed`
  permettent de préparer le catalogue séparément. `npm run dev:local` démarre uniquement Next.js.
- Pour importer une sauvegarde créée par `npm run backup`, pars d'une base locale migrée et vide,
  avant le premier seed. Lance `npm run db:restore:dev -- "chemin/vers/le/dossier-avec-manifest"`
  puis `npm run dev:local`. Une base déjà remplie bloque la restauration. Garde les données hors du dépôt.
- Après `npx playwright install chromium`, lance `npm run test:integration` pour recréer uniquement
  les services de test, appliquer les migrations et exécuter Playwright. Ne lance pas les deux suites
  Playwright simultanément. Elles partagent le port 15372.
- Arrête Next.js avec Ctrl+C puis lance `npm run docker:down`. Les volumes de développement restent
  disponibles au prochain démarrage. N'ajoute pas `-v`, qui supprimerait ces volumes.

## Essai temporaire sans Docker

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
