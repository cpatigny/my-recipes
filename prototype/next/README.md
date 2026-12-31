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

`npm test` applique le schéma à une instance PostgreSQL locale en mémoire avec PGlite. Les tests chargent `db/demo.sql` et vérifient la lecture des recettes, l’ordre des ingrédients et étapes, ainsi que l’autorisation et la génération d’un lien temporaire pour une photo.

Pour préparer l’intégration, utilise une base Neon de test vide et un bucket privé sur le même environnement. Applique une fois le schéma, puis charge les données fictives avec `psql` depuis `prototype/next`.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/001-recipes.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/002-recipe-editor.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/demo.sql
```

Le dépôt de recettes côté serveur utilise `DATABASE_URL`. Le stockage utilise `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` et `NEON_PHOTO_BUCKET`. Garde ces variables côté serveur et utilise un identifiant Neon avec la permission `storage:read` pour la consultation. Pour le jeu de démo, l’objet correspondant est `recipes/demo-carottes/photo.webp`, à charger avec une clé d’écriture distincte. [Configuration des identifiants de stockage Neon](https://neon.com/docs/storage/authentication)

Avec `MYRECIPES_CATALOG=neon` dans l’environnement serveur, la liste et les fiches lisent la base après vérification de la session du compte admin ou d’un compte invité. Sans ce réglage, les écrans utilisent le jeu de démonstration public. Active le réglage sur l’environnement de validation une fois les variables PostgreSQL, stockage et Auth renseignées.

Les photos du carnet privé sont servies par `/recette/:slug/photo`. Cette route vérifie la session, retrouve la clé enregistrée dans la recette, puis redirige vers un lien valable deux minutes. Le navigateur charge la photo directement, avec l’optimisation et la mise en cache partagée de Next.js désactivées pour cette route. [Accès utilisateur aux fichiers Neon](https://neon.com/docs/storage/user-files), [Images authentifiées dans Next.js](https://nextjs.org/docs/app/api-reference/components/image#src)

Le compte admin peut ajouter et modifier une recette dans le catalogue Neon. Le serveur enregistre la recette, les groupes, les ingrédients et les étapes dans une seule transaction. Une modification faite depuis un ancien formulaire est refusée pour préserver les changements enregistrés depuis son ouverture. Pour les nouveaux fichiers, configure `NEON_PHOTO_WRITE_KEY_ID` et `NEON_PHOTO_WRITE_SECRET` avec une clé d’écriture distincte. Les photos de 1 Mo maximum sont encodées en WebP. Les anciens objets restent dans le bucket après un remplacement ou un retrait.

La liste de courses conserve la clé `shopping-list` et les identifiants de recette de la version Firebase. Elle se retrouve lors d’une bascule sur le même domaine et dans le même navigateur. Un site Netlify de test a son propre stockage local. Les portions chiffrées ajustent les quantités de la fiche et de la liste de courses. Les portions libres comme « 2 à 3 » restent affichées telles quelles.

L’administration permet de créer, modifier et supprimer les entrées du catalogue. Retirer une catégorie laisse ses recettes sans catégorie. Avant de retirer un ingrédient ou une unité déjà utilisés, modifie les recettes concernées. La suppression d’une recette retire sa fiche et l’accès à sa photo depuis le carnet. L’objet privé reste dans le bucket.

## Connexion et comptes invités

Sur l’environnement Neon de test, active Managed Better Auth et la connexion par e-mail et mot de passe. Désactive l’inscription publique dans les paramètres Neon et crée le compte directement via le point d’accès de gestion `POST /projects/{project_id}/branches/{branch_id}/auth/users`. Récupère l’identifiant du compte créé. [Configuration et gestion des comptes Neon](https://neon.com/docs/auth/guides/manage-auth-api)

Ajoute l’origine exacte de l’application, protocole compris, aux domaines autorisés de cette branche. Autorise localhost sur l’environnement de développement si tu testes depuis ta machine. [Domaines autorisés par Neon Auth](https://neon.com/docs/auth/guides/configure-domains)

Définis ces variables côté serveur dans `.env.local` pour le développement ou dans les paramètres de l’environnement Netlify correspondant.

| Variable | Valeur |
| --- | --- |
| `NEON_AUTH_BASE_URL` | URL Auth de la branche Neon |
| `NEON_AUTH_COOKIE_SECRET` | Secret aléatoire propre à cet environnement, à générer avec `openssl rand -base64 32` |
| `NEON_ADMIN_USER_ID` | Identifiant du compte créé sur cette branche |
| `NEON_READER_USER_IDS` | Identifiants des comptes invités séparés par des virgules. Laisse la variable vide pour limiter l’accès à l’administrateur. |

Crée les comptes de la famille sur la même branche Neon et ajoute leurs identifiants à `NEON_READER_USER_IDS`. Ils peuvent ouvrir les recettes et les photos et utiliser leur liste de courses. L’ajout, la modification, la suppression et la gestion du catalogue restent réservés au compte dont l’identifiant correspond à `NEON_ADMIN_USER_ID`. Pour retirer un accès, enlève l’identifiant de la variable de l’environnement concerné et redéploie.

Teste la connexion par `/connexion` avec chaque rôle, l’accès direct à `/admin` et la déconnexion depuis `/compte`. Les pages, les actions serveur et la route qui signe les photos vérifient la session à chaque accès. [SDK serveur Neon pour Next.js](https://neon.com/docs/auth/reference/nextjs-server)

## Préparation de l’import Firebase

L’import travaille à partir de deux copies locales. Utilise le JSON exporté à la racine de Realtime Database et le dossier contenant les fichiers de `recipe-images/` dans Firebase Storage. Conserve les noms d’origine, y compris les espaces et les accents, et garde ces fichiers hors du dépôt. [Exporter Realtime Database en JSON](https://firebase.google.com/docs/database/manage-data-console)

Depuis `prototype/next` avec Node 24, exécute la commande suivante en indiquant les chemins des copies locales.

```sh
npm run import:firebase -- "/chemin/snapshot.json" "/chemin/recipe-images"
```

Le script valide les références et le chargement du SQL dans PostgreSQL en mémoire. Il affiche ensuite les décomptes et l’emplacement d’un dossier temporaire contenant `import.sql`, les photos sous `objects/recipes/` et `manifest.json`. Le manifeste associe chaque photo à son nom Firebase, sa clé Neon et son empreinte SHA-256. Les identifiants et slugs sont conservés. Les photos JPEG, PNG, WebP et AVIF sont copiées octet pour octet. Une photo absente, un format non pris en charge ou une référence orpheline interrompt la préparation. Le compte Firebase est recréé séparément dans Neon Auth.

Pour la répétition sur Neon, utilise un bucket privé et une base de test vide avec les deux migrations de `db/` appliquées dans l’ordre. Configure un remote rclone `neon-test` avec des identifiants de lecture et d’écriture limités à cet environnement. Depuis le dossier de l’import préparé, si le manifeste contient des photos, copie-les et vérifie leur contenu avant de charger le SQL. [Configurer rclone pour Neon](https://neon.com/docs/storage/rclone)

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

Crée un site Netlify distinct pour cette démo et sélectionne la branche du prototype. Renseigne `prototype/next` comme **Base directory** pour utiliser le `netlify.toml` du prototype. Le fichier fixe Node 24, la commande `npm run build` et le dossier `.next`. L’adaptateur Netlify prend en charge le routage et `next/image`. [Configuration Netlify pour un dépôt avec plusieurs projets](https://docs.netlify.com/build/configure-builds/monorepos/#how-netlify-finds-your-configuration-files)

Vérifie la liste, l’accès direct à une fiche, la réponse 404 sur un slug inconnu et le chargement de la photo sur mobile. Le site familial continue d’utiliser la configuration Netlify à la racine du dépôt.
