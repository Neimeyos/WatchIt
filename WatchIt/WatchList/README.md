# WatchIt

## Lancer le site

- npm install
- npx drizzle-kit migrate
- npm start


Puis ouvrir http://localhost:8080. Au premier démarrage, la seed (`db/seed.js`) remplit la base si elle est vide.
Pour changer de port : `PORT=3000 npm start` (ou `$env:PORT=3000; npm start` sous PowerShell).

Pour repartir d'une base neuve : arrêter le serveur, supprimer `db/database.db`, relancer `npx drizzle-kit migrate` puis `npm start`.

## API

- `GET /api/accueil` : oeuvres "À la une" (lues dans la base).
- `GET /api/catalogue` : oeuvres filtrées et triées, plus la liste des genres.
- `GET /api/oeuvres/:id` : une oeuvre avec son créateur, sa franchise et ses genres.
