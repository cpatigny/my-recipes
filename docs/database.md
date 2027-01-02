# PostgreSQL et Prisma 7

Les opérations courantes utilisent les modèles Prisma. Les agrégations du catalogue, le calcul de version des photos, l’appel à `save_recipe` et le détachement des recettes lors du retrait d’une catégorie utilisent du SQL paramétré via `Prisma.sql` et `$queryRaw`. Chaque écriture composée reste atomique en une instruction PostgreSQL.

## Appliquer des migrations sur une cible isolée

Ces commandes modifient la base ciblée. Les tests ordinaires utilisent PGlite et n’en ont pas besoin. Pour un essai d’intégration, choisis une base dédiée sans données réelles et vérifie la branche Neon. Depuis la racine, utilise son URI directe sans pooler. Le [fichier Prisma](../prisma.config.ts) lit aussi `.env.local` et `.env`. Vérifie la cible avant chaque exécution.

Dans PowerShell 7.1 ou ultérieur, saisis la commande suivante puis colle l’URI à l’invite. Elle reste dans l’environnement de cette session jusqu’au retrait de la variable.

```powershell
$env:DIRECT_URL = Read-Host "URI directe de la base de test" -MaskInput
if (-not $env:DIRECT_URL) { throw "URI absente" }
try {
  npm.cmd run db:migrate
  if ($LASTEXITCODE -ne 0) { throw "Migration interrompue" }
  npm.cmd run db:status
} finally {
  Remove-Item Env:DIRECT_URL
}
```

Si la variable est déjà fournie par le terminal, les commandes seules suffisent.

```sh
npm run db:migrate
npm run db:status
```

Prisma conserve les migrations appliquées dans PostgreSQL. `prisma/schema.prisma` décrit les tables et leurs relations. Les fichiers de `prisma/migrations` conservent aussi la fonction transactionnelle d’enregistrement des recettes et la contrainte sur les clés des photos. Le build Netlify génère le client, tandis que `db:migrate` reste une étape de déploiement explicite. Pour un essai d’import Firebase, laisse la base vide après les migrations. Charge `db/demo.sql` avec `psql` uniquement si tu souhaites un jeu fictif sur cette base. [Migrations Prisma ORM 7](https://www.prisma.io/docs/orm/v7/prisma-client/deployment/deploy-database-changes-with-prisma-migrate)

L’administration permet de créer, modifier et supprimer les entrées du catalogue. Retirer une catégorie laisse ses recettes sans catégorie. Avant de retirer un ingrédient ou une unité déjà utilisés, modifie les recettes concernées. La suppression d’une recette retire sa fiche et l’accès à sa photo depuis le carnet. L’objet privé reste dans le bucket.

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
