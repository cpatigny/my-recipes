# MyRecipes

MyRecipes est un carnet de recettes React qui utilise Firebase Auth, Realtime Database et Storage.

## Démarrer en local

Installe Node.js 24, le CLI Firebase et le JDK requis par ta version du CLI. Sur cette machine, le CLI 12.3.0 est disponible avec Java 20.

Sous Windows, place le dossier `bin` du JDK avant le raccourci Oracle `javapath` dans le `PATH`. Si le raccourci lance Java à la place du CLI, l’émulateur Database peut conserver le port 19000 après l’arrêt.

```sh
npm ci
npm run dev:firebase
```

Cette commande démarre les trois émulateurs du projet fictif `demo-my-recipes`, crée le compte local et ajoute deux recettes de démonstration. Ouvre l’adresse affichée par Vite, généralement `http://localhost:5173`. L’interface des émulateurs est accessible à `http://127.0.0.1:19401`. Les données sont temporaires et recréées à chaque démarrage.

Pour te connecter à l’administration locale, utilise `admin@example.com` avec le mot de passe `password`. Ce compte est fourni pour les émulateurs.

`npm run test:unit` lance les tests unitaires et de composants sans démarrer Firebase. `npm run test:firebase` lance aussi les tests d’intégration sur une instance locale neuve. Arrête d’abord la session de développement si elle occupe les ports des émulateurs.

Pour les parcours navigateur, installe Chromium avec `npx playwright install chromium`, puis lance `npm run test:e2e`. La commande démarre ses propres émulateurs et un serveur Vite local. GitHub Actions exécute le lint, le build et les deux suites sur les pull requests et sur les branches `main` et `modernisation`. Le workflow utilise Firebase CLI 16.0.1 avec Java 25.

Pour démarrer les services dans deux terminaux, lance cette commande dans le premier.

```sh
firebase emulators:start --config firebase.emulators.json --project demo-my-recipes --only auth,database,storage
```

Dans le second, exécute `npm run firebase:seed`, puis `npm run dev`. Ces commandes fonctionnent sans connexion à un compte Firebase. `npm run build` et `npm run preview` utilisent également les émulateurs en local.

## Déploiement Netlify

Renseigne les valeurs du SDK Web de l’application Firebase dans les variables Netlify suivantes, avec une portée limitée au **contexte Production** et disponibles pendant le build.

- `FIREBASE_WEB_API_KEY`
- `FIREBASE_WEB_AUTH_DOMAIN`
- `FIREBASE_WEB_DATABASE_URL`
- `FIREBASE_WEB_PROJECT_ID`
- `FIREBASE_WEB_STORAGE_BUCKET`
- `FIREBASE_WEB_MESSAGING_SENDER_ID`
- `FIREBASE_WEB_APP_ID`

Le build s’arrête si une valeur de production manque ou si Netlify demande une preview ou un build de branche. Les règles présentes sous `firebase/` servent aux émulateurs. Netlify publie uniquement les fichiers du frontend dans `dist`.
