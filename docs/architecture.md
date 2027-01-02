# Architecture

Le [catalogue](../app/catalog.tsx) et les fiches sont rendus par Next.js App Router. Les composants React gèrent les interactions dans le navigateur. Panda CSS génère les styles à partir des composants et du [thème](../panda-theme.mjs).

## De la recherche à la fiche

1. En mode Neon, le serveur charge les catégories et les résumés en une requête PostgreSQL. Il vérifie la session en parallèle pour afficher les commandes d’administration.
2. Le navigateur reçoit les résumés et filtre les titres localement. Une recherche s’étend à toutes les catégories. La [liste](../app/catalog-list.tsx) affiche 20 cartes à la fois et ajoute le lot suivant à l’approche du bas de page. Le bouton reste utilisable sans `IntersectionObserver`.
3. La fiche charge les ingrédients, les groupes et les étapes dans leur ordre d’enregistrement. La photo est indépendante du texte. Si le téléchargement échoue, un pictogramme conserve la place de l’image.

## Panier

La liste de courses conserve la clé `shopping-list` et les identifiants de recette de la version Firebase. Elle se retrouve lors d’une bascule sur le même domaine et dans le même navigateur. Un site Netlify de test a son propre stockage local. Les portions chiffrées ajustent les quantités de la fiche et de la liste de courses. Les portions libres comme « 2 à 3 » restent affichées telles quelles.

## Écriture

Les actions serveur vérifient la session et l’identifiant du compte autorisé avant toute mutation. La [sauvegarde d’une recette](../app/ajouter/actions.ts) valide le brouillon, envoie la nouvelle photo éventuelle sous une clé unique, puis appelle la fonction PostgreSQL `save_recipe`. Le numéro de révision protège contre une modification concurrente.

Le bucket et PostgreSQL ne partagent pas de transaction. Si l’écriture en base échoue après le transfert, un fichier sans référence peut subsister. L’[inventaire des photos](image-storage.md) permet de le repérer.

## Environnements

| Mode | Données | Administration |
| --- | --- | --- |
| `npm run essai` | PGlite et stockage local en mémoire | Compte fictif |
| `npm run dev` sans variables | [Recettes de démonstration](../app/recipes.ts) | Indisponible |
| Prévisualisation Netlify | Démonstration imposée au build | Désactivée |
| Production configurée | PostgreSQL, Neon Auth et bucket privé | Compte unique |

Firebase intervient uniquement dans la [préparation facultative d’un import](database.md) depuis des copies locales.
