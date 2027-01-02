# Connexion du compte administrateur

Sur la branche Neon cible, active Managed Better Auth et la connexion par e-mail et mot de passe. Désactive l’inscription publique dans les paramètres Neon et crée le compte directement via le point d’accès de gestion `POST /projects/{project_id}/branches/{branch_id}/auth/users`. Récupère l’identifiant du compte créé. [Configuration et gestion des comptes Neon](https://neon.com/docs/auth/guides/manage-auth-api)

Ajoute l’origine exacte de l’application, protocole compris, aux domaines autorisés de cette branche. Autorise localhost sur l’environnement de développement si tu testes depuis ta machine. [Domaines autorisés par Neon Auth](https://neon.com/docs/auth/guides/configure-domains)

Définis ces variables côté serveur dans `.env.local` pour le développement ou dans les paramètres de l’environnement Netlify correspondant.

| Variable | Valeur |
| --- | --- |
| `NEON_AUTH_BASE_URL` | URL HTTPS complète du service Auth de la branche, se terminant par `/auth`. Le chemin `/auth` seul ne suffit pas. |
| `NEON_AUTH_COOKIE_SECRET` | Secret aléatoire propre à cet environnement, à générer avec `openssl rand -base64 32` |
| `NEON_ADMIN_USER_ID` | Identifiant du compte créé sur cette branche |

Seul le compte dont l’identifiant correspond à `NEON_ADMIN_USER_ID` peut utiliser les écrans d’administration et modifier le contenu du carnet.

Teste la connexion par `/connexion`, l’accès direct à `/admin` et la déconnexion depuis `/compte`. Les pages et actions serveur d’administration vérifient la session à chaque accès. [SDK serveur Neon pour Next.js](https://neon.com/docs/auth/reference/nextjs-server)

## Protections côté serveur et navigateur

Le carnet reste public. Les consignes `noindex` et `nofollow` ne contrôlent pas l’accès. Les écritures exigent une session dont les identifiants de session et d’utilisateur correspondent au compte configuré. Le SDK peut conserver les données de session 30 secondes. Pour la connexion à PostgreSQL, privilégie un rôle applicatif limité aux opérations nécessaires sur les tables et fonctions du carnet. Réserve le rôle propriétaire aux migrations.

La politique HTTP de `next.config.ts` interdit notamment l’intégration en iframe et limite les formulaires à la même origine. Elle autorise les aperçus locaux des photos et les polices Google. Elle bloque les gestionnaires d’événements HTML en ligne mais laisse les balises script de Next.js et du correctif d’hydratation fonctionner. Une [politique stricte avec nonce](https://nextjs.org/docs/app/guides/content-security-policy) demanderait de gérer un nonce par réponse et de revoir le rendu statique.

## Limiter les requêtes sur Netlify

Les deux fonctions dans `netlify/edge-functions` déclarent des [règles Netlify](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/) par IP et domaine sur 60 secondes. Elles laissent Next.js traiter les requêtes admises.

- `/photos/*` autorise 300 requêtes pour permettre le défilement du catalogue. L’ancienne URL par recette redirige sous ce chemin. Sur une même instance, les lectures simultanées d’une même clé partagent le téléchargement après vérification de chaque référence.
- `/connexion` autorise 20 requêtes, affichages et envois confondus. Cette limite vise ce chemin uniquement. Elle ne couvre pas les appels directs au service d’authentification.

Vérifier la présence des deux règles dans **Post-processing** du journal de déploiement. Un build réussi ne garantit pas leur activation. En cas de dépassement, Netlify peut répondre HTTP 429 après un délai de quelques secondes. Les appareils derrière une même IP partagent le budget. Les variantes servies par le CDN d’images en dehors de ces chemins ne sont pas directement limitées. Ces règles ne plafonnent ni la consommation globale ni la facture.
