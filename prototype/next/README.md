# Prototype Next.js de MyRecipes

La démo contient une recette originale et une photo générée pour le projet. Elle reprend la liste sur `/` et le format des liens existants sur `/recette/:slug`. Les données sont locales au prototype. Le build fonctionne sans variables Firebase ou Neon.

## Vérifier en local

Depuis `prototype/next` avec Node 24.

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

Pour ouvrir la démo publique de l’interface et lancer les vérifications rapides.

```sh
npm run dev
npm run lint
npm test
npm run build
```

Le serveur de développement affiche son adresse, généralement `http://localhost:3000`.

Panda CSS génère `styled-system` à l’installation. Les deux applications chargent les mêmes couleurs, typographies et points de rupture depuis `panda-theme.mjs`. Dans Next.js, le reset Panda est limité aux composants déjà repris de l’interface Vite.

## Données et photos

`npm test` applique le schéma à une instance PostgreSQL locale en mémoire avec PGlite. Les tests chargent `db/demo.sql` et vérifient la lecture des recettes, l’ordre des ingrédients et étapes, ainsi que l’autorisation et la génération d’un lien temporaire pour une photo.

Pour préparer l’intégration, utilise la branche Neon `test` et un bucket privé sur cette branche. Depuis `prototype/next`, renseigne `DIRECT_URL` dans `.env.local` avec l’URI directe de la branche `test`, sans pooler. Applique les migrations avec Prisma ORM 7.

```sh
npm run db:migrate
npm run db:status
```

Prisma conserve les migrations appliquées dans PostgreSQL. `prisma/schema.prisma` décrit les tables et leurs relations. Les fichiers de `prisma/migrations` conservent aussi la fonction transactionnelle d’enregistrement des recettes et la contrainte sur les clés des photos. Le build Netlify génère le client, tandis que `db:migrate` reste une étape de déploiement explicite. Pour un essai d’import Firebase, laisse la base vide après les migrations. Charge `db/demo.sql` avec `psql` uniquement si tu souhaites un jeu fictif sur cette base. [Migrations Prisma ORM 7](https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate)

Le client Prisma côté serveur utilise `DATABASE_URL`, l’URI Neon avec pooler. Le stockage utilise `NEON_PHOTO_ENDPOINT`, `NEON_PHOTO_REGION`, `NEON_PHOTO_READ_KEY_ID`, `NEON_PHOTO_READ_SECRET` et `NEON_PHOTO_BUCKET`. Garde ces variables côté serveur et utilise un identifiant Neon avec la permission `storage:read` pour la consultation. Pour le jeu de démo, l’objet correspondant est `recipes/demo-carottes/photo.webp`, à charger avec une clé d’écriture distincte. [Configuration des identifiants de stockage Neon](https://neon.com/docs/storage/authentication)

Dans Netlify, les [fonctions réservent les variables de région et d’identification AWS](https://docs.netlify.com/build/functions/environment-variables/). Utilise les noms ci-dessous dans le contexte Production uniquement.

| Variable Netlify | Valeur dans Neon |
| --- | --- |
| `NEON_PHOTO_ENDPOINT` | `AWS_ENDPOINT_URL_S3` |
| `NEON_PHOTO_REGION` | `AWS_REGION` |
| `NEON_PHOTO_BUCKET` | Nom du bucket privé |
| `NEON_PHOTO_READ_KEY_ID` et `NEON_PHOTO_READ_SECRET` | `AWS_ACCESS_KEY_ID` et `AWS_SECRET_ACCESS_KEY` de la clé de lecture |
| `NEON_PHOTO_WRITE_KEY_ID` et `NEON_PHOTO_WRITE_SECRET` | Même paire pour la clé d’écriture distincte |

Avec `MYRECIPES_CATALOG=neon` dans l’environnement serveur, la liste, les fiches et les courses utilisent Neon et sont accessibles sans compte. Sans ce réglage, les écrans utilisent le jeu de démonstration public. Active le réglage sur l’environnement de validation une fois les variables PostgreSQL, stockage et Auth renseignées.

Les photos des recettes sont servies par `/recette/:slug/photo`. Cette route publique retrouve la clé de la photo associée à la recette puis redirige vers un lien valable deux minutes. Le bucket reste privé. Le navigateur charge la photo directement, avec l’optimisation et la mise en cache partagée de Next.js désactivées pour cette route. [Accès utilisateur aux fichiers Neon](https://neon.com/docs/storage/user-files)

Le compte admin peut ajouter et modifier une recette dans le catalogue Neon. Le serveur enregistre la recette, les groupes, les ingrédients et les étapes dans une seule transaction. Une modification faite depuis un ancien formulaire est refusée pour préserver les changements enregistrés depuis son ouverture. Pour les nouveaux fichiers, configure `NEON_PHOTO_WRITE_KEY_ID` et `NEON_PHOTO_WRITE_SECRET` avec une clé d’écriture distincte. Les photos de 1 Mo maximum sont encodées en WebP. Les anciens objets restent dans le bucket après un remplacement ou un retrait.

La liste de courses conserve la clé `shopping-list` et les identifiants de recette de la version Firebase. Elle se retrouve lors d’une bascule sur le même domaine et dans le même navigateur. Un site Netlify de test a son propre stockage local. Les portions chiffrées ajustent les quantités de la fiche et de la liste de courses. Les portions libres comme « 2 à 3 » restent affichées telles quelles.

L’administration permet de créer, modifier et supprimer les entrées du catalogue. Retirer une catégorie laisse ses recettes sans catégorie. Avant de retirer un ingrédient ou une unité déjà utilisés, modifie les recettes concernées. La suppression d’une recette retire sa fiche et l’accès à sa photo depuis le carnet. L’objet privé reste dans le bucket.

## Connexion du compte administrateur

Sur l’environnement Neon de test, active Managed Better Auth et la connexion par e-mail et mot de passe. Désactive l’inscription publique dans les paramètres Neon et crée le compte directement via le point d’accès de gestion `POST /projects/{project_id}/branches/{branch_id}/auth/users`. Récupère l’identifiant du compte créé. [Configuration et gestion des comptes Neon](https://neon.com/docs/auth/guides/manage-auth-api)

Ajoute l’origine exacte de l’application, protocole compris, aux domaines autorisés de cette branche. Autorise localhost sur l’environnement de développement si tu testes depuis ta machine. [Domaines autorisés par Neon Auth](https://neon.com/docs/auth/guides/configure-domains)

Définis ces variables côté serveur dans `.env.local` pour le développement ou dans les paramètres de l’environnement Netlify correspondant.

| Variable | Valeur |
| --- | --- |
| `NEON_AUTH_BASE_URL` | URL Auth de la branche Neon |
| `NEON_AUTH_COOKIE_SECRET` | Secret aléatoire propre à cet environnement, à générer avec `openssl rand -base64 32` |
| `NEON_ADMIN_USER_ID` | Identifiant du compte créé sur cette branche |

Seul le compte dont l’identifiant correspond à `NEON_ADMIN_USER_ID` peut utiliser les écrans d’administration et modifier le contenu du carnet.

Teste la connexion par `/connexion`, l’accès direct à `/admin` et la déconnexion depuis `/compte`. Les pages et actions serveur d’administration vérifient la session à chaque accès. [SDK serveur Neon pour Next.js](https://neon.com/docs/auth/reference/nextjs-server)

## Préparation de l’import Firebase

L’import travaille à partir de deux copies locales. Utilise le JSON exporté à la racine de Realtime Database et le dossier contenant les fichiers de `recipe-images/` dans Firebase Storage. Conserve les noms d’origine, y compris les espaces et les accents, et garde ces fichiers hors du dépôt. [Exporter Realtime Database en JSON](https://firebase.google.com/docs/database/manage-data-console)

Depuis `prototype/next` avec Node 24, exécute la commande suivante en indiquant les chemins des copies locales.

```sh
npm run import:firebase -- "/chemin/snapshot.json" "/chemin/recipe-images"
```

Le script valide les références et le chargement du SQL dans PostgreSQL en mémoire. Il affiche ensuite les décomptes et l’emplacement d’un dossier temporaire contenant `import.sql`, les photos sous `objects/recipes/` et `manifest.json`. Le manifeste associe chaque photo à son nom Firebase, sa clé Neon et son empreinte SHA-256. Les identifiants et slugs sont conservés. Les photos JPEG, PNG, WebP et AVIF sont copiées octet pour octet. Une photo absente, un format non pris en charge ou une référence orpheline interrompt la préparation. Le compte Firebase est recréé séparément dans Neon Auth.

Pour la répétition sur Neon, utilise un bucket privé et une base de test vide après `npm run db:migrate`. Configure un remote rclone `neon-test` avec des identifiants de lecture et d’écriture limités à cet environnement. Depuis le dossier de l’import préparé, si le manifeste contient des photos, copie-les et vérifie leur contenu avant de charger le SQL. [Configurer rclone pour Neon](https://neon.com/docs/storage/rclone)

```sh
rclone copy --immutable objects "neon-test:$NEON_IMPORT_PHOTO_BUCKET"
rclone check --download --one-way objects "neon-test:$NEON_IMPORT_PHOTO_BUCKET"
```

Une fois la copie vérifiée, utilise une URI qui pointe vers la base de test. L’insertion s’effectue dans une seule transaction et refuse toute table de recettes déjà remplie. Compare les décomptes `INSERT` affichés par `psql` aux valeurs non nulles du manifeste.

```sh
psql -X "$NEON_IMPORT_DATABASE_URL" -v ON_ERROR_STOP=1 -f import.sql
```

Utilise un nouvel environnement vide pour rejouer l’import depuis une autre sauvegarde. Garde le SQL et le manifeste dans le dossier privé de la sauvegarde.

## Déployer sur Netlify en test

Crée un site Netlify distinct et sélectionne `migration-next-neon` comme branche de déploiement. Renseigne `prototype/next` comme **Base directory** pour utiliser le `netlify.toml` du prototype. Le fichier fixe Node 24, la commande `npm run build` et le dossier `.next`. Il active explicitement l’adaptateur Next.js de Netlify pour générer la fonction de rendu serveur et les règles de routage. Pour le premier déploiement, laisse les variables Neon vides et vérifie que le journal mentionne le runtime Next.js et une fonction à déployer, puis ouvre la démo et `/connexion`. [Configuration Netlify pour un dépôt avec plusieurs projets](https://docs.netlify.com/build/configure-builds/monorepos/#how-netlify-finds-your-configuration-files)

Pour valider la connexion réelle, configure la branche Neon de test, son bucket privé et son compte administrateur. Place les variables décrites plus haut dans le contexte du site Netlify de test, puis enregistre son origine HTTPS exacte dans Neon Auth. Applique les migrations sur la base de test et charge le jeu fictif ou prépare un import de répétition selon les commandes ci-dessus. Vérifie que le catalogue, les fiches, les photos et les courses s’ouvrent après déconnexion, tandis que les écrans d’administration demandent la connexion. Connecte-toi ensuite pour vérifier l’envoi et le remplacement d’une photo. Le site familial continue d’utiliser la configuration Netlify à la racine du dépôt.

Une fois l’essai accepté, réserve un créneau pour suspendre temporairement les changements de recettes, récupérer une copie finale de Firebase, préparer l’import puis vérifier les décomptes et les fichiers sur la cible. Prévois la bascule du site familial et conserve l’ancien déploiement ainsi que la sauvegarde Firebase pour pouvoir revenir en arrière. Un panier de courses existant reste accessible lorsque le navigateur retrouve le même domaine.

Le carnet installé conserve son manifeste et la route `/sw.js` sur le domaine existant. Après la bascule, ce service worker remplace l’ancien worker Vite et retire uniquement le cache de précalcul Workbox du site. Les recettes demandent une connexion Internet. Lors du test Netlify, vérifie aussi l’ajout au menu d’accueil du téléphone. Lors de la bascule, rouvre le carnet installé une fois en ligne et vérifie que le panier est toujours là. [Installer une application Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps), [Identifiant d’un manifeste web](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)
