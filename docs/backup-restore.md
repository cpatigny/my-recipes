# Sauvegarder et restaurer le carnet Neon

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
