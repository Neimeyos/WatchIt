# WatchIt - Fiche projet

## Pitch

WatchIt permet de suivre les animés, mangas et manhwas que l'on regarde ou que l'on lit.
On parcourt un catalogue d'oeuvres rangées par créateur, franchise et genre, et on ajoute celles qui nous intéressent à sa liste perso.
Pour chaque oeuvre suivie, on note l'épisode ou le chapitre où on s'est arrêté, avec un petit commentaire, et on peut la mettre en favori.
Les oeuvres d'une même histoire sont regroupées par franchise (par exemple le manhwa et l'animé Solo Leveling).

## Membres du groupe

Ethan SOULLIAGE, Enzo BONY et Victor ROMEAS

## Stack technique

- **Node.js + Express** pour le serveur : c'est ce qu'on a vu en cours.
- **SQLite** pour la base de données : elle tient dans un seul fichier, il n'y a rien à installer à côté.
- **Drizzle ORM** (avec drizzle-kit pour les migrations) pour écrire les requêtes en JavaScript.
- **HTML / CSS / JavaScript** côté navigateur : les pages HTML sont fixes, et leur JavaScript va chercher les données au serveur avec `fetch` (routes `/api/...`).

On reste sur les technos vues en cours pour pouvoir expliquer chaque ligne à l'oral.

## Entités

- **Oeuvre** : id, type (anime / manga / manhwa), titre, description, image_url, nb_total, statut (en cours / terminé), annee_sortie, note_moyenne, a_consommer, mis_en_avant, createur_id, franchise_id
- **Créateur** : id, nom, type (auteur / studio), pays
- **Franchise** : id, nom, description
- **Genre** : id, nom

Tables techniques (ne comptent pas comme entités) :

- **OeuvreGenre** : oeuvre_id, genre_id (table de liaison)
- **Utilisateur** : id, pseudo, email, mot_de_passe, date_inscription
- **Suivi** : id, utilisateur_id, oeuvre_id, progression, statut_lecture, note_perso, favori, commentaire, date_maj

## Relations

- **1-N** : un créateur a plusieurs oeuvres, une oeuvre a un seul créateur.
- **1-N** : une franchise a plusieurs oeuvres, une oeuvre est dans une franchise (ou aucune, par exemple un one-shot).
- **N-N** : une oeuvre a plusieurs genres, un genre concerne plusieurs oeuvres (table OeuvreGenre).

## Entités A et B (entièrement gérables)

- **A : Oeuvre** : création, liste (catalogue), détail, modification de tous ses champs (créateur, franchise et genres compris), suppression.
- **B : Créateur** : création, liste, détail avec ses oeuvres, modification, suppression.

Un créateur qui a encore des oeuvres ne peut pas être supprimé : on affiche un message, il faut d'abord changer le créateur de ses oeuvres ou les supprimer.

## Seed

Le seed est écrit en dur dans `db/seed.js`. Il se lance au démarrage du serveur, avant la première requête, et seulement si la base est vide (pas de doublons quand on relance).

- 10 créateurs : 5 auteurs (Eiichirō Oda, Masashi Kishimoto, Hajime Isayama, Chugong, SIU) et 5 studios (Toei Animation, Studio Pierrot, Wit Studio, A-1 Pictures, Telecom Animation Film)
- 5 franchises : One Piece, Naruto, L'Attaque des Titans, Solo Leveling, Tower of God
- 8 genres : Action, Aventure, Fantasy, Drame, Comédie, Mystère, Surnaturel, Horreur
- 12 oeuvres (le manga ou manhwa et l'animé de chaque franchise), reliées à leurs créateurs, franchises et genres (50 liens oeuvre-genre)
- des oeuvres mises en avant ("À consommer d'urgence") et 5 oeuvres "À la une"
- 5 utilisateurs de test et 15 suivis, dont quelques favoris

## Mise en avant (page d'accueil)

- **Ce qui est mis en avant** : les oeuvres marquées "À consommer d'urgence", affichées dans la section du même nom sur la page d'accueil.
- **Mettre en avant / retirer** : une case à cocher "À consommer d'urgence" sur la page de chaque oeuvre.

En plus, la section "À la une" de l'accueil affiche les 5 oeuvres qui ont le plus de votes (compteur `mis_en_avant`).
