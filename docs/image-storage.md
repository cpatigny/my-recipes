# Photos et stockage

Les cartes, fiches et listes de courses partagent une URL publique `/photos/:id/:version`. La version dépend uniquement de la clé de stockage. Chaque remplacement crée un objet distinct. La route vérifie que la recette référence toujours cette version puis lit le fichier côté serveur avec la clé de lecture. Le bucket reste privé. Le navigateur ne reçoit aucune URL signée. Les anciens onglets peuvent encore demander `/recette/:slug/photo`. [Accès utilisateur aux fichiers Neon](https://neon.com/docs/storage/user-files)

Les cartes, fiches et miniatures du panier utilisent `next/image`. Les réponses réussies de la route versionnée autorisent 30 jours de cache public. L’ancienne route et les erreurs restent en `no-store`. Un remplacement change l’URL immédiatement dans les nouvelles données. Après suppression, une copie déjà en cache peut rester accessible jusqu’à expiration. Cette politique convient uniquement aux photos destinées à la consultation publique.

Pour vérifier le déploiement, ouvrir une recette dans l’onglet Réseau du navigateur, inspecter la largeur demandée et le format retourné, puis recharger avec le cache activé. Vérifier séparément les en-têtes de la source et ceux de la variante optimisée. Le test local couvre l’optimiseur Next.js. Le comportement du CDN doit être contrôlé sur Netlify.

Le compte admin peut ajouter et modifier une recette dans le catalogue Neon. Le serveur enregistre la recette, les groupes, les ingrédients et les étapes dans une seule transaction. Une modification faite depuis un ancien formulaire est refusée pour préserver les changements enregistrés depuis son ouverture. Pour les nouveaux fichiers, configure `NEON_PHOTO_WRITE_KEY_ID` et `NEON_PHOTO_WRITE_SECRET` avec une clé d’écriture distincte. Les photos de 1 Mo maximum sont encodées en WebP. Les anciens objets restent dans le bucket après un remplacement ou un retrait.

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
