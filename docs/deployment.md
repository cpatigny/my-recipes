# Déployer sur Netlify

Déploie la branche `main` depuis la racine du dépôt. Laisse **Base directory** et **Package directory** vides. Le fichier `netlify.toml` fixe Node 24, la commande `npm run build` et le dossier de publication `.next`. Il active l’[adaptateur Next.js de Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/). Le routage passe par Next.js, sans redirection globale vers `index.html`.

Réserve les variables de la base réelle au contexte Production. Sur Netlify, tout build hors du contexte `production` utilise le catalogue fictif et désactive la connexion, même si `MYRECIPES_CATALOG=neon` est hérité. Ne configure pas `DIRECT_URL` sur Netlify. Les migrations Prisma et l’import restent indépendants du déploiement. Ne rejoue pas l’import sur une base remplie.

## Variables de production

Utilise une même branche Neon pour la base, le compte et le bucket privé. Pour un nouveau projet, vérifie la disponibilité des trois services dans la région choisie avant de créer les ressources. Configure les [identifiants de stockage Neon](https://neon.com/docs/storage/authentication) avec une clé de lecture distincte. Traite l’URI PostgreSQL, le secret des cookies et les paires de clés du stockage comme des secrets. Ne préfixe aucune de ces variables par `NEXT_PUBLIC_`.

Dans Netlify, les [fonctions réservent les variables de région et d’identification AWS](https://docs.netlify.com/build/functions/environment-variables/). Utilise les noms ci-dessous dans le contexte Production uniquement.

| Variable Netlify | Valeur dans Neon |
| --- | --- |
| `MYRECIPES_CATALOG` | `neon` pour activer le catalogue réel |
| `DATABASE_URL` | URI PostgreSQL avec pooler |
| `NEON_AUTH_BASE_URL` | URL HTTPS complète du service Auth de cette branche |
| `NEON_AUTH_COOKIE_SECRET` | Secret aléatoire d’au moins 32 caractères |
| `NEON_ADMIN_USER_ID` | Identifiant du [compte administrateur](security.md) |
| `NEON_PHOTO_ENDPOINT` | `AWS_ENDPOINT_URL_S3` |
| `NEON_PHOTO_REGION` | `AWS_REGION` |
| `NEON_PHOTO_BUCKET` | Nom du bucket privé |
| `NEON_PHOTO_READ_KEY_ID` et `NEON_PHOTO_READ_SECRET` | `AWS_ACCESS_KEY_ID` et `AWS_SECRET_ACCESS_KEY` de la clé de lecture |
| `NEON_PHOTO_WRITE_KEY_ID` et `NEON_PHOTO_WRITE_SECRET` | Même paire pour la clé d’écriture distincte |

## Vérifier et revenir en arrière

1. Sur la prévisualisation, vérifier le commit, le catalogue fictif, la recherche, une fiche ouverte directement et une image. La connexion indique son indisponibilité et `/courses` renvoie une 404 en mode démo. Tester l’administration et le panier avec [le serveur d’essai](development.md).
2. Dans le journal Netlify, vérifier la présence de l’adaptateur et des deux [règles de limitation](security.md) dans **Post-processing**. Une CI verte ne suffit pas à confirmer ces règles.
3. Avant de publier, conserver une [sauvegarde vérifiée](backup-restore.md) et l’identifiant du précédent déploiement fonctionnel. Suspendre les modifications pendant la bascule.
4. Après publication, contrôler le nombre de recettes, le défilement mobile, le panier, une fiche et le [chargement des photos](image-storage.md) en navigation anonyme. Vérifier la connexion puis la déconnexion. Garder les essais de création et de suppression sur des données fictives.
5. Si un parcours essentiel échoue, republier le déploiement fonctionnel précédent depuis Netlify. Cette opération ne restaure ni PostgreSQL ni les fichiers. Vérifier la compatibilité du schéma et réconcilier les changements éventuels avant de reprendre les saisies.

Le carnet installé conserve son manifeste et la route `/sw.js` sur le domaine existant. Après la bascule, ce service worker remplace l’ancien worker Vite et retire uniquement le cache de précalcul Workbox du site. Les recettes demandent une connexion Internet. Lors du test Netlify, vérifie aussi l’ajout au menu d’accueil du téléphone. Lors de la bascule, rouvre le carnet installé une fois en ligne et vérifie que le panier est toujours là. [Installer une application Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps), [Identifiant d’un manifeste web](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/id)
