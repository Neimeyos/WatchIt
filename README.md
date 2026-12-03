# WatchIt

## Présentation

WatchIt est un site pour suivre les animés, mangas et manhwas que l'on regarde ou que l'on lit.
On parcourt un catalogue d'oeuvres (avec recherche, filtres et tri), chaque oeuvre a sa page avec son créateur, sa franchise et ses genres.
On ajoute des oeuvres à sa liste perso, on les met en favori, et on note l'épisode ou le chapitre où on s'est arrêté avec un petit commentaire.
La page d'accueil montre les oeuvres à la une, ses favoris et les oeuvres à consommer d'urgence.

## Stack technique

- **Langage** : JavaScript (Node.js)
- **Serveur** : Express 5
- **Base de données** : SQLite (fichier `WatchIt/WatchList/db/database.db`, créé par les migrations)
- **ORM** : Drizzle ORM, avec drizzle-kit pour les migrations et le client `@libsql/client`
- **Autres librairies** : dotenv (variables d'environnement), nodemon (redémarrage auto en développement)
- **Front** : pages HTML + CSS + JavaScript, qui vont chercher leurs données au serveur avec `fetch` sur les routes `/api/...`

## Prérequis

- Node.js 22 ou plus (testé avec Node.js 24) et npm
- Git

Rien d'autre : SQLite est un simple fichier, il n'y a pas de serveur de base de données à lancer.

## Lancement

Depuis un clone vierge du dépôt :

```bash
git clone https://github.com/Neimeyos/WatchIt.git
cd WatchIt/WatchIt/WatchList
# installation des dépendances
npm install
# variables d'environnement (chemin de la base)
cp .env.example .env
# création de la base de données (migrations)
npx drizzle-kit migrate
# démarrage : le seed remplit la base au premier lancement, avant que le serveur accepte des requêtes
npm start
```

URL de l'application une fois lancée : http://localhost:8080

Pour repartir d'une base neuve : arrêter le serveur, supprimer `db/database.db`, puis relancer `npx drizzle-kit migrate` et `npm start`.

## Comptes de test

Il n'y a pas encore de page de connexion : le site fait comme si l'utilisateur **luffy_fan** (id 1) était connecté (constante `UTILISATEUR_ID` dans `index.js`). C'est sa liste, ses favoris et sa progression qui s'affichent.

Le seed crée 5 comptes, tous avec le mot de passe `watchit123` : luffy_fan, hokage, eren_j, hunter_s, bam25.

## Correspondance avec le sujet

### Nos choix

- **Entité A** : Oeuvre
- **Entité B** : Créateur
- **Relations 1-N** : Créateur → Oeuvres, Franchise → Oeuvres
- **Relation N-N** : Oeuvre ↔ Genre (table `OeuvreGenre`)
- **Mise en avant (F13 / F14)** : les oeuvres "À consommer d'urgence". La section "À la une" de l'accueil est un classement par nombre de votes (rempli par le seed) en plus du sujet, ce n'est pas elle qui sert pour F14.
- **Seed** (`db/seed.js`, lancé au démarrage si la base est vide) : 10 créateurs, 5 franchises, 8 genres, 12 oeuvres, 50 liens oeuvre-genre, 5 utilisateurs, 15 suivis. 3 oeuvres sont mises en avant "À consommer d'urgence" (Naruto Shippuden, Solo Leveling Saison 2, Tower of God en animé) et 5 sont "À la une".

### Exigences

| # | Où le vérifier |
|---|---|
| D1 | `WatchIt/WatchList/db/schema.js` : Oeuvre, Createur, Franchise, Genre |
| D2 | `db/schema.js` : `createur_id` et `franchise_id` dans Oeuvre |
| D3 | `db/schema.js` : table `OeuvreGenre` |
| D4 | `db/seed.js`, appelé dans `demarrer()` (`index.js`) avant `app.listen` |
| F1 | `/catalogue` → bouton "+ Ajouter une oeuvre" → `/oeuvre/nouvelle` |
| F2 | `/catalogue` |
| F3 | `/oeuvre?id=1` |
| F4 | `/oeuvre?id=1` → bouton "Modifier" → `/oeuvre/modifier?id=1` (tous les champs, créateur, franchise et genres compris) |
| F5 | `/oeuvre?id=1` → bouton "Supprimer" (avec confirmation ; supprime aussi ses liens aux genres et les suivis des utilisateurs) |
| F6 | `/createurs` → bouton "+ Ajouter un créateur" → `/createur/nouveau` |
| F7 | `/createurs` (lien "Créateurs" dans le header) |
| F8 | `/createur?id=1` |
| F9 | `/createur?id=1` → bouton "Modifier" → `/createur/modifier?id=1` (nom, type, pays). Ses oeuvres (relation 1-N) se changent depuis le champ "Créateur" du formulaire de chaque oeuvre |
| F10 | `/createur?id=1` → bouton "Supprimer". Un créateur qui a encore des oeuvres ne peut pas être supprimé (une oeuvre a forcément un créateur) : un message liste ses oeuvres. Pour tester : créer un créateur, puis le supprimer |
| F11 | `/createur?id=1` (les oeuvres d'un créateur), `/franchise?id=1` (les oeuvres d'une franchise) |
| F12 | Modification : cases à cocher "Genres" dans `/oeuvre/modifier?id=1`. Visible des deux côtés : `/oeuvre?id=1` (ses genres) et `/genre?id=1` (ses oeuvres) |
| F13 | `/` : section "À consommer d'urgence" |
| F14 | `/oeuvre?id=1` : case "À consommer d'urgence" |
| N1 | Header présent sur toutes les pages (`public/js/header.js`) |
| N2 | Toutes les cartes d'oeuvres mènent à `/oeuvre?id=`, chaque créateur de `/createurs` mène à sa page, et sur la page d'une oeuvre son créateur, sa franchise et ses genres sont des liens |
| N3 | Voir "Ordre des listes" ci-dessous |
| N4 | Toutes les pages |

### Ordre des listes

- Catalogue et "Ma liste" : par titre (tri par note, note perso ou année au choix dans le menu)
- Liste des créateurs : par nom
- Oeuvres d'un créateur : de la plus récente à la plus ancienne (année de sortie)
- Menus créateur et franchise, et cases des genres dans le formulaire d'une oeuvre : par ordre alphabétique
- Oeuvres d'une franchise et "Dans la même franchise" : dans l'ordre de sortie, de la plus ancienne à la plus récente
- Oeuvres d'un genre : par titre
- Genres d'une oeuvre : par ordre alphabétique
- Accueil "À la une" : par nombre de votes, du plus grand au plus petit
- Accueil "Favori" et "À consommer d'urgence" : par titre
