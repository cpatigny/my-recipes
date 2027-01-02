# Diagnostic côté serveur

| Symptôme | Premier contrôle |
| --- | --- |
| La page affiche les recettes fictives | Vérifier le contexte Netlify et la valeur de `MYRECIPES_CATALOG` dans le [guide de déploiement](deployment.md). |
| La connexion est indisponible | En prévisualisation, c’est attendu. Ailleurs, vérifier la [configuration Auth](security.md) et le dernier déploiement. |
| La page d’accueil renvoie 404 | Contrôler la racine du dépôt, la publication de `.next` et l’exécution de l’adaptateur dans le journal Netlify. |
| Une photo manque | Vérifier le statut de la source et celui de l’image optimisée séparément. Une 404 peut indiquer une ancienne version. Pour une 503, relever `X-Event-Id` sur la source. |
| Une ancienne version demande encore une image supprimée | Recharger la fiche et vérifier la version dans l’URL. Consulter la [politique de cache](image-storage.md). |

## Lire les événements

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
