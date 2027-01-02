# MyRecipes

Carnet de recettes public avec recherche, fiches, portions et liste de courses. Un compte administrateur gère les recettes et les photos. L’application utilise Next.js, Panda CSS, Prisma 7, PostgreSQL, Neon Auth et un bucket privé Neon Object Storage.

## Vérifier en local

Depuis la racine du dépôt avec Node 24.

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
npm run test:coverage
npm run build
```

Le serveur de développement affiche son adresse, généralement `http://localhost:3000`.

Avec la version récente de Node 24 utilisée en CI, `npm run test:coverage` exécute les tests Node et affiche les lignes non couvertes. La CI exige au moins 80 % des lignes, 85 % des branches et 90 % des fonctions sur les fichiers TypeScript de `catalog`, `editor`, `server`, `migration` et `db`, hors tests. Les fichiers jamais chargés comptent pour zéro ligne couverte. Les parcours Playwright vérifient séparément les pages, les actions serveur et les interactions du navigateur. Ils ne contribuent pas à ces pourcentages.

Panda CSS génère `styled-system` à l’installation. Le thème est défini dans `panda-theme.mjs`.

## Maintenance des dépendances

Chaque lundi, Dependabot recherche les mises à jour npm et GitHub Actions. Les versions mineures et correctives sont regroupées par écosystème, avec un groupe dédié à Prisma. Les PR nécessitent une revue et la CI. Aucune fusion automatique n’est configurée ici.

Vérifie régulièrement `npm outdated` et `npm audit`. Les changements majeurs de Prisma, TypeScript et `@types/node` sont à préparer manuellement. Garde les trois paquets Prisma sur la même version 7, les types Node alignés sur `.nvmrc` et TypeScript dans la plage prise en charge par `typescript-eslint`.

React Aria Components reste en 1.21.1. Avec les versions 1.22.1 et 1.23.0, le parcours Playwright d’ajout de recette ne parvient plus à sélectionner « carotte » au clic. Ces deux versions sont exclues des propositions de mise à jour. Pour la prochaine version, vérifier le clic, le clavier et la sélection sur mobile avant fusion.

## Données et photos

`npm test` applique le schéma à une instance PostgreSQL locale en mémoire avec PGlite. Les tests des dépôts utilisent Prisma 7 et son adaptateur Neon HTTP. Le transport est simulé en local et accepte uniquement l’URL fictive du jeu de test. Les parcours Playwright utilisent le même format de réponse SQL.

Les opérations courantes utilisent les modèles Prisma. Les agrégations du catalogue, le calcul de version des photos, l’appel à `save_recipe` et le détachement des recettes lors du retrait d’une catégorie utilisent du SQL paramétré via `Prisma.sql` et `$queryRaw`. Chaque écriture composée reste atomique en une instruction PostgreSQL.

Pour préparer l’intégration, utilise la branche Neon `test` et un bucket privé sur cette branche. Depuis la racine du dépôt, renseigne `DIRECT_URL` dans `.env.local` avec l’URI directe de la branche `test`, sans pooler. Applique les migrations avec Prisma ORM 7.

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

Les cartes, fiches et listes de courses partagent une URL publique `/photos/:id/:version`. La version dépend uniquement de la clé de stockage. Chaque remplacement crée un objet distinct. La route vérifie que la recette référence toujours cette version puis lit le fichier côté serveur avec la clé de lecture. Le bucket reste privé. Le navigateur ne reçoit aucune URL signée. Les anciens onglets peuvent encore demander `/recette/:slug/photo`. [Accès utilisateur aux fichiers Neon](https://neon.com/docs/storage/user-files)

Les cartes, fiches et miniatures du panier utilisent `next/image`. Les réponses réussies de la route versionnée autorisent 30 jours de cache public. L’ancienne route et les erreurs restent en `no-store`. Un remplacement change l’URL immédiatement dans les nouvelles données. Après suppression, une copie déjà en cache peut rester accessible jusqu’à expiration. Cette politique convient uniquement aux photos destinées à la consultation publique.

Pour vérifier le déploiement, ouvrir une recette dans l’onglet Réseau du navigateur, inspecter la largeur demandée et le format retourné, puis recharger avec le cache activé. Vérifier séparément les en-têtes de la source et ceux de la variante optimisée. Le test local couvre l’optimiseur Next.js. Le comportement du CDN doit être contrôlé sur Netlify.

Le compte admin peut ajouter et modifier une recette dans le catalogue Neon. Le serveur enregistre la recette, les groupes, les ingrédients et les étapes dans une seule transaction. Une modification faite depuis un ancien formulaire est refusée pour préserver les changements enregistrés depuis son ouverture. Pour les nouveaux fichiers, configure `NEON_PHOTO_WRITE_KEY_ID` et `NEON_PHOTO_WRITE_SECRET` avec une clé d’écriture distincte. Les photos de 1 Mo maximum sont encodées en WebP. Les anciens objets restent dans le bucket après un remplacement ou un retrait.

La liste de courses conserve la clé `shopping-list` et les identifiants de recette de la version Firebase. Elle se retrouve lors d’une bascule sur le même domaine et dans le même navigateur. Un site Netlify de test a son propre stockage local. Les portions chiffrées ajustent les quantités de la fiche et de la liste de courses. Les portions libres comme « 2 à 3 » restent affichées telles quelles.

L’administration permet de créer, modifier et supprimer les entrées du catalogue. Retirer une catégorie laisse ses recettes sans catégorie. Avant de retirer un ingrédient ou une unité déjà utilisés, modifie les recettes concernées. La suppression d’une recette retire sa fiche et l’accès à sa photo depuis le carnet. L’objet privé reste dans le bucket.

### Limiter les requêtes sur Netlify

Les deux fonctions dans `netlify/edge-functions` déclarent des [règles Netlify](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/) par IP et domaine sur 60 secondes. Elles laissent Next.js traiter les requêtes admises.

- `/photos/*` autorise 300 requêtes pour permettre le défilement du catalogue. L’ancienne URL par recette redirige sous ce chemin. Sur une même instance, les lectures simultanées d’une même clé partagent le téléchargement après vérification de chaque référence.
- `/connexion` autorise 20 requêtes, affichages et envois confondus. Cette limite vise ce chemin uniquement. Elle ne couvre pas les appels directs au service d’authentification.

Vérifier la présence des deux règles dans **Post-processing** du journal de déploiement. Un build réussi ne garantit pas leur activation. En cas de dépassement, Netlify peut répondre HTTP 429 après un délai de quelques secondes. Les appareils derrière une même IP partagent le budget. Les variantes servies par le CDN d’images en dehors de ces chemins ne sont pas directement limitées. Ces règles ne plafonnent ni la consommation globale ni la facture.

## Connexion du compte administrateur

Sur la branche Neon cible, active Managed Better Auth et la connexion par e-mail et mot de passe. Désactive l’inscription publique dans les paramètres Neon et crée le compte directement via le point d’accès de gestion `POST /projects/{project_id}/branches/{branch_id}/auth/users`. Récupère l’identifiant du compte créé. [Configuration et gestion des comptes Neon](https://neon.com/docs/auth/guides/manage-auth-api)

Ajoute l’origine exacte de l’application, protocole compris, aux domaines autorisés de cette branche. Autorise localhost sur l’environnement de développement si tu testes depuis ta machine. [Domaines autorisés par Neon Auth](https://neon.com/docs/auth/guides/configure-domains)

Définis ces variables côté serveur dans `.env.local` pour le développement ou dans les paramètres de l’environnement Netlify correspondant.

| Variable | Valeur |
| --- | --- |
| `NEON_AUTH_BASE_URL` | URL Auth de la branche Neon |
| `NEON_AUTH_COOKIE_SECRET` | Secret aléatoire propre à cet environnement, à générer avec `openssl rand -base64 32` |
| `NEON_ADMIN_USER_ID` | Identifiant du compte créé sur cette branche |

Seul le compte dont l’identifiant correspond à `NEON_ADMIN_USER_ID` peut utiliser les écrans d’administration et modifier le contenu du carnet.

Teste la connexion par `/connexion`, l’accès direct à `/admin` et la déconnexion depuis `/compte`. Les pages et actions serveur d’administration vérifient la session à chaque accès. [SDK serveur Neon pour Next.js](https://neon.com/docs/auth/reference/nextjs-server)

### Protections côté serveur et navigateur

Le carnet reste public. Les consignes `noindex` et `nofollow` ne contrôlent pas l’accès. Les écritures exigent une session dont les identifiants de session et d’utilisateur correspondent au compte configuré. Le SDK peut conserver les données de session 30 secondes. Pour la connexion à PostgreSQL, privilégie un rôle applicatif limité aux opérations nécessaires sur les tables et fonctions du carnet. Réserve le rôle propriétaire aux migrations.

La politique HTTP de `next.config.ts` interdit notamment l’intégration en iframe et limite les formulaires à la même origine. Elle autorise les aperçus locaux des photos et les polices Google. Elle bloque les gestionnaires d’événements HTML en ligne mais laisse les balises script de Next.js et du correctif d’hydratation fonctionner. Une [politique stricte avec nonce](https://nextjs.org/docs/app/guides/content-security-policy) demanderait de gérer un nonce par réponse et de revoir le rendu statique.

### Diagnostic côté serveur

Dans les journaux de la fonction Next.js, rechercher `operation` et `reason` à l’heure de l’incident. Les événements d’erreur ont un `eventId` aléatoire. Pour une réponse 503 de la route source d’une photo, chercher la valeur de l’en-tête `X-Event-Id`. Une variante CDN peut avoir d’autres en-têtes.

| Événement | Vérification |
| --- | --- |
| `auth.config` avec `NOT_CONFIGURED` | Vérifier les trois variables Auth du contexte déployé. |
| `auth.login` avec `INVALID_ORIGIN` | Comparer l’origine à la liste des domaines autorisés Neon, sans barre finale. |
| `auth.login` avec `NOT_ADMIN` | Vérifier l’identifiant du compte sur la bonne branche Neon. |
| `photo.read` ou `photo.write` avec `AccessDenied` | Contrôler les droits de la clé correspondante sur le bucket. |
| `TOO_MANY_REQUESTS` | Un fournisseur a signalé une limite. Les blocages Netlify avant Next.js ne passent pas par ces journaux. |
| `SLOW` | Réponse reçue en au moins 1 500 ms. Comparer les durées sur plusieurs requêtes. |

Le module de diagnostic ne conserve que des motifs prédéfinis. Une erreur inconnue devient `UNAVAILABLE`. Ne pas ajouter de requête SQL, d’adresse e-mail, de cookie, de clé de fichier ou d’erreur brute aux journaux.

## Inventaire des photos

Depuis la racine du dépôt, utilise les variables de lecture de la sauvegarde dans un terminal privé. La clé doit pouvoir lister le préfixe `recipes/` et lire les métadonnées. Aucune commande ne télécharge les images pour comparer leur contenu.

```sh
npm run photos:audit
npm run photos:audit -- "/chemin/rapports-prives"
```

La première commande affiche les totaux. La seconde ajoute un rapport JSON dans un dossier existant hors du dépôt. Garde ce fichier privé et intact. Il contient les clés manquantes, les objets ignorés et les candidats au nettoyage. Une même taille et un même ETag indiquent un doublon possible. Ce rapprochement ne déclenche aucune suppression.

### Nettoyage manuel facultatif

1. Utilise uniquement ton propre rapport, vieux d’au moins 30 jours. Vérifie la branche, le bucket et les candidats. L’âge porte sur la première observation dans ce rapport. Une réutilisation temporaire entre les deux inventaires ne peut pas être détectée.
2. Conserve une copie indépendante des objets à retirer. La sauvegarde du carnet exclut les photos orphelines. Suspends les modifications, imports et restaurations pendant le nettoyage. La dernière lecture SQL et la suppression du fichier ne forment pas une transaction commune.
3. Fournis uniquement dans ce terminal une clé de suppression dédiée avec `NEON_PHOTO_DELETE_KEY_ID` et `NEON_PHOTO_DELETE_SECRET`. Ne configure pas ces variables sur le site. La commande suivante demande réellement la suppression des candidats encore admissibles.

```sh
npm run photos:cleanup -- "/chemin/rapports-prives/photo-audit-1234567890000.json" --confirm-delete-orphans
```

Le programme refuse un changement de cible, une base sans photo référencée ou une référence manquante. Il compare le rapport au nouvel inventaire, relit les métadonnées puis vérifie la référence SQL avant chaque demande de suppression avec `IfMatch`. La prise en charge de cette condition par le fournisseur reste à vérifier. [Neon décrit DeleteObject comme une suppression logique sur la branche courante](https://neon.com/docs/storage/s3-compatibility). Relance l’inventaire après toute exécution, y compris si elle s’interrompt après quelques fichiers.

## Sauvegarder et restaurer le carnet Neon

Avec Node 24, utilise un terminal privé depuis la racine du dépôt. Les commandes lisent les variables du processus uniquement. Garde les identifiants hors de Git et choisis un dossier parent existant, privé et extérieur au dépôt. La sauvegarde contient les recettes en clair. Elle exclut les comptes, les secrets, les paniers locaux et les objets non référencés.

Pour exporter, définis `DATABASE_URL` et les variables `NEON_PHOTO_ENDPOINT`, `NEON_PHOTO_REGION`, `NEON_PHOTO_BUCKET`, `NEON_PHOTO_READ_KEY_ID`, `NEON_PHOTO_READ_SECRET`. La base est lue en une seule requête. Évite de nettoyer le stockage pendant la copie. Le nom du nouveau dossier est affiché avant la vérification.

```sh
npm run backup -- "/chemin/sauvegardes"
npm run backup:verify -- "/chemin/sauvegardes/myrecipes-AAAA-MM-JJ-xxxxxx"
```

Le dossier contient `database.json`, `manifest.json` et les photos sous `images/`. La vérification hors ligne contrôle les empreintes SHA-256, les références et les décomptes, puis rejoue les migrations et le chargement dans PostgreSQL en mémoire. Conserve une copie indépendante du dossier complet. Les empreintes détectent les altérations accidentelles. Restaure uniquement des sauvegardes de confiance.

Pour restaurer, prépare une branche Neon vide et son bucket privé, applique les migrations et suspends les écritures. Préfixe toutes les variables précédentes par `RESTORE_` (par exemple `RESTORE_DATABASE_URL`) et ajoute `RESTORE_NEON_PHOTO_WRITE_KEY_ID` et `RESTORE_NEON_PHOTO_WRITE_SECRET` de la cible. Vérifie que le stockage et la base correspondent bien à cette branche.

```sh
npm run backup:restore -- "/chemin/sauvegardes/myrecipes-AAAA-MM-JJ-xxxxxx" --confirm-empty-target
```

La restauration refuse les tables déjà remplies et les fichiers existants de contenu différent. Elle relit chaque objet avant de charger les sept tables dans une transaction. En cas d’interruption, des objets peuvent rester dans le bucket. Les copies identiques sont réutilisées lors d’une reprise. Vérifie les décomptes, le catalogue et les photos avant de changer de cible. Configure Neon Auth séparément.

## Préparation de l’import Firebase

L’import travaille à partir de deux copies locales. Utilise le JSON exporté à la racine de Realtime Database et le dossier contenant les fichiers de `recipe-images/` dans Firebase Storage. Conserve les noms d’origine, y compris les espaces et les accents, et garde ces fichiers hors du dépôt. [Exporter Realtime Database en JSON](https://firebase.google.com/docs/database/manage-data-console)

Depuis la racine du dépôt avec Node 24, exécute la commande suivante en indiquant les chemins des copies locales.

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

## Déployer sur Netlify

Déploie la branche `main` depuis la racine du dépôt. Laisse **Base directory** et **Package directory** vides. Le fichier `netlify.toml` fixe Node 24, la commande `npm run build` et le dossier de publication `.next`. Il active l’[adaptateur Next.js de Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/). Le routage passe par Next.js, sans redirection globale vers `index.html`.

Réserve les variables de la base réelle au contexte Production. Sur Netlify, tout build hors du contexte `production` utilise le catalogue fictif et désactive la connexion, même si `MYRECIPES_CATALOG=neon` est hérité. Ne configure pas `DIRECT_URL` sur Netlify. Les migrations Prisma et l’import restent indépendants du déploiement. Ne rejoue pas l’import sur une base remplie.

Avant la bascule, suspends les modifications du carnet et conserve la sauvegarde et le dernier déploiement fonctionnel. Vérifie le chargement du catalogue, une fiche ouverte par son URL, les photos et le panier en navigation anonyme. Vérifie ensuite la connexion de l’administrateur et la déconnexion. En cas de retour à l’ancien déploiement, réconcilie les éventuelles modifications faites depuis la bascule avant de reprendre les saisies.

Le carnet installé conserve son manifeste et la route `/sw.js` sur le domaine existant. Après la bascule, ce service worker remplace l’ancien worker Vite et retire uniquement le cache de précalcul Workbox du site. Les recettes demandent une connexion Internet. Lors du test Netlify, vérifie aussi l’ajout au menu d’accueil du téléphone. Lors de la bascule, rouvre le carnet installé une fois en ligne et vérifie que le panier est toujours là. [Installer une application Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps), [Identifiant d’un manifeste web](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)
