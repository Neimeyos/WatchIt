// Si tu modifies une table ici, refais une migration pour que la base suive

const { sql } = require("drizzle-orm");
const { sqliteTable, integer, text, real, primaryKey } = require("drizzle-orm/sqlite-core");

const createurTable = sqliteTable("Createur", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nom: text("nom").notNull(),
    type: text("type").notNull(), // "auteur" ou "studio"
    pays: text("pays").notNull(),
});

const franchiseTable = sqliteTable("Franchise", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nom: text("nom").notNull(),
    description: text("description"),
});

const genreTable = sqliteTable("Genre", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nom: text("nom").notNull().unique(),
});

const oeuvreTable = sqliteTable("Oeuvre", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    type: text("type").notNull(), // "anime", "manga" ou "manhwa"
    titre: text("titre").notNull(),
    description: text("description"),
    image_url: text("image_url"),
    nb_total: integer("nb_total"), // null = série en cours, total pas encore connu
    statut: text("statut"),        // "en cours" ou "terminé" 
    annee_sortie: integer("annee_sortie"),
    note_moyenne: real("note_moyenne"),
    a_consommer: integer("a_consommer").notNull().default(0), // Dans la rubrique urgence
    mis_en_avant: integer("mis_en_avant").notNull().default(0), // votes "À la une"
    // Pas de onDelete : on peut pas supprimer un créateur qui a encore des oeuvres
    createur_id: integer("createur_id").notNull().references(() => createurTable.id),
    // Peut être vide (oeuvre sans franchise)
    franchise_id: integer("franchise_id").references(() => franchiseTable.id, { onDelete: "set null" }),
});

// Table de liaison : une ligne par couple (oeuvre, genre)
const oeuvreGenreTable = sqliteTable("OeuvreGenre", {
    oeuvre_id: integer("oeuvre_id").notNull().references(() => oeuvreTable.id, { onDelete: "cascade" }),
    genre_id: integer("genre_id").notNull().references(() => genreTable.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.oeuvre_id, t.genre_id] })]);

const utilisateurTable = sqliteTable("Utilisateur", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    pseudo: text("pseudo").notNull().unique(),
    email: text("email").notNull().unique(),
    mot_de_passe: text("mot_de_passe").notNull(), // le hash, pas le mot de passe (voir services/motDePasse.js)
    date_inscription: integer("date_inscription", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

// Infos perso d'un utilisateur sur une oeuvre (la table Oeuvre, elle, est commune à tout le monde)
const suiviTable = sqliteTable("Suivi", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    utilisateur_id: integer("utilisateur_id").notNull().references(() => utilisateurTable.id, { onDelete: "cascade" }),
    oeuvre_id: integer("oeuvre_id").notNull().references(() => oeuvreTable.id, { onDelete: "cascade" }),
    progression: integer("progression").notNull().default(0), // dernier épisode / chapitre vu
    statut_lecture: text("statut_lecture").notNull().default("à commencer"), // "à commencer", "en cours", "terminé"
    note_perso: integer("note_perso"), // sur 10
    favori: integer("favori", { mode: "boolean" }).notNull().default(false),
    commentaire: text("commentaire"), // petite note perso à côté de la progression, peut être vide
    date_maj: integer("date_maj", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

module.exports = {
    createurTable,
    franchiseTable,
    genreTable,
    oeuvreTable,
    oeuvreGenreTable,
    utilisateurTable,
    suiviTable,
};
