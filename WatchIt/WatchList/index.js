const express = require("express");
const path = require("path");
const { sql, desc, gt, eq, and, ne, asc, like, inArray, getTableColumns } = require("drizzle-orm");
const db = require("./db");
const { oeuvreTable, createurTable, franchiseTable, genreTable, oeuvreGenreTable, suiviTable } = require("./db/schema");
const seed = require("./db/seed");

const app = express();
const PORT = process.env.PORT || 8080;

// Pas encore de connexion : on fait comme si l'utilisateur 1 (luffy_fan) était connecté.
// Quand il y aura une connexion, il suffira de remplacer ce 1 par l'id de la personne connectée.
const UTILISATEUR_ID = 1;

// Cherche la ligne Suivi de l'utilisateur pour une oeuvre (null s'il ne suit pas cette oeuvre)
async function trouverSuivi(oeuvreId) {
    const suivis = await db
        .select()
        .from(suiviTable)
        .where(and(eq(suiviTable.oeuvre_id, oeuvreId), eq(suiviTable.utilisateur_id, UTILISATEUR_ID)));
    return suivis[0] || null;
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// public/css/style.css -> /css/style.css
app.use(express.static(path.join(__dirname, "public")));

// Donne le chemin d'un fichier HTML : page("Catalogue", "Catalogue.html") -> .../pages/Catalogue/Catalogue.html
function page(dossier, fichier) {
    return path.join(__dirname, "pages", dossier, fichier);
}

// Les pages renvoient juste le HTML, leur JS va chercher les données via /api/...

app.get("/", (req, res) => {
    res.sendFile(page("accueil", "Accueil.html"));
});

app.get("/catalogue", (req, res) => {
    res.sendFile(page("Catalogue", "Catalogue.html"));
});

app.get("/ma-liste", (req, res) => {
    res.sendFile(page("CataloguePerso", "CataloguePerso.html"));
});

app.get("/profil", (req, res) => {
    res.sendFile(page("Profil", "Profil.html"));
});

// /oeuvre?id=3 : c'est la page qui lit l'id
app.get("/oeuvre", (req, res) => {
    res.sendFile(page("Oeuvre", "Oeuvre.html"));
});

app.get("/createur", (req, res) => {
    res.sendFile(page("Createur", "Createur.html"));
});

app.get("/franchise", (req, res) => {
    res.sendFile(page("Franchise", "Franchise.html"));
});

// Les 5 oeuvres avec le plus de votes "À la une"
app.get("/api/accueil", async (req, res) => {
    const aLaUne = await db
        .select()
        .from(oeuvreTable)
        .where(gt(oeuvreTable.mis_en_avant, 0))
        .orderBy(desc(oeuvreTable.mis_en_avant))
        .limit(5);

    res.json({ aLaUne: aLaUne });
});

// Les 5 oeuvres qui sont à consommer d'urgence
app.get("/api/accueilAConsommer", async (req, res) => {
        // Modification temporaire pour tester
        const aConsommer = await db
            .select() 
            .from(oeuvreTable)
            .where(eq(oeuvreTable.a_consommer, 1))
            .limit(5);

        res.json({ aConsommer });
});

app.get("/api/accueilFavori", async (req, res) => {
    const Favori = await db
        .select(getTableColumns(oeuvreTable))
        .from(oeuvreTable)
        .innerJoin(suiviTable, eq(suiviTable.oeuvre_id, oeuvreTable.id))
        // Seulement les favoris de l'utilisateur
        .where(and(eq(suiviTable.favori, true), eq(suiviTable.utilisateur_id, UTILISATEUR_ID)))
        .orderBy(oeuvreTable.titre)
        .limit(5)

    res.json({ Favori });
})

// Modifier le statut "À consommer" d'une oeuvre
app.patch("/api/oeuvres/:id/consommer", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
            return res.status(400).json({ erreur: "ID invalide" });
        }

    const aConsommer = req.body.a_consommer;

    // Modifier la valeur dans la base de données
    await db
        .update(oeuvreTable)
        .set({ a_consommer: aConsommer })
        .where(eq(oeuvreTable.id, id));

    res.json({ succes: true, a_consommer: aConsommer });
});

// Mettre / enlever une oeuvre des favoris de l'utilisateur
app.patch("/api/oeuvres/:id/favori", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
            return res.status(400).json({ erreur: "ID invalide" });
        }

    const Favori = req.body.favori;

    const suivi = await trouverSuivi(id);
    if (suivi) {
        // L'utilisateur suit déjà l'oeuvre : on modifie seulement SA ligne
        await db
            .update(suiviTable)
            .set({ favori: Favori })
            .where(eq(suiviTable.id, suivi.id));
    } else {
        // Il ne la suit pas encore : on crée sa ligne (l'oeuvre arrive aussi dans "Ma liste")
        await db
            .insert(suiviTable)
            .values({ utilisateur_id: UTILISATEUR_ID, oeuvre_id: id, favori: Favori });
    }

    res.json({ succes: true, favori: Favori });
});

// Ajouter une oeuvre à "Ma liste" (= créer la ligne Suivi de l'utilisateur)
app.put("/api/oeuvres/:id/suivi", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    // Si elle est déjà dans sa liste, il n'y a rien à faire
    const suivi = await trouverSuivi(id);
    if (!suivi) {
        await db.insert(suiviTable).values({ utilisateur_id: UTILISATEUR_ID, oeuvre_id: id });
    }

    res.json({ succes: true });
});

// Enlever une oeuvre de "Ma liste" (= supprimer la ligne Suivi de l'utilisateur, favori compris)
app.delete("/api/oeuvres/:id/suivi", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    await db
        .delete(suiviTable)
        .where(and(eq(suiviTable.oeuvre_id, id), eq(suiviTable.utilisateur_id, UTILISATEUR_ID)));

    res.json({ succes: true });
});

// Catalogue : toutes les oeuvres, avec les filtres choisis sur la page
// Exemple : /api/catalogue?q=naruto&type=anime&genre=1&statut=terminé&tri=note
app.get("/api/catalogue", async (req, res) => {
    const q = req.query.q;
    const type = req.query.type;
    const genre = req.query.genre;
    const statut = req.query.statut;
    const tri = req.query.tri;

    // On ajoute une condition pour chaque filtre rempli
    const conditions = [];
    if (q) {
        conditions.push(like(oeuvreTable.titre, "%" + q + "%")); // le titre contient le texte
    }
    if (type) {
        conditions.push(eq(oeuvreTable.type, type));
    }
    if (statut) {
        conditions.push(eq(oeuvreTable.statut, statut));
    }
    if (genre) {
        // Les genres sont dans la table OeuvreGenre : on cherche d'abord les oeuvres qui ont ce genre
        const liens = await db.select().from(oeuvreGenreTable).where(eq(oeuvreGenreTable.genre_id, Number(genre)));
        const ids = [];
        for (const lien of liens) {
            ids.push(lien.oeuvre_id);
        }
        conditions.push(inArray(oeuvreTable.id, ids));
    }

    // Ordre d'affichage (par titre si rien n'est choisi)
    let ordre = asc(oeuvreTable.titre);
    if (tri === "note") {
        ordre = desc(oeuvreTable.note_moyenne);
    }
    if (tri === "annee") {
        ordre = desc(oeuvreTable.annee_sortie);
    }

    // and(...conditions) = toutes les conditions doivent être vraies (sans condition = toutes les oeuvres)
    const oeuvres = await db.select().from(oeuvreTable).where(and(...conditions)).orderBy(ordre);

    // Tous les genres, pour remplir le menu de la page
    const genres = await db.select().from(genreTable).orderBy(asc(genreTable.nom));

    res.json({ oeuvres: oeuvres, genres: genres });
});

// Catalogue : toutes les oeuvres, avec les filtres choisis sur la page
// Exemple : /api/catalogue?q=naruto&type=anime&genre=1&statut=terminé&tri=note
app.get("/api/cataloguePerso", async (req, res) => {
    const q = req.query.q;
    const type = req.query.type;
    const genre = req.query.genre;
    const statut = req.query.statut;
    const tri = req.query.tri;

    // On ajoute une condition pour chaque filtre rempli
    const conditions = [];

    // "Ma liste" = seulement les oeuvres suivies par l'utilisateur (pas celles des autres comptes)
    conditions.push(eq(suiviTable.utilisateur_id, UTILISATEUR_ID));

    if (q) {
        conditions.push(like(oeuvreTable.titre, "%" + q + "%")); // le titre contient le texte
    }
    if (type) {
        conditions.push(eq(oeuvreTable.type, type));
    }
    if (statut === "en cours" || statut === "terminé") {
        conditions.push(eq(oeuvreTable.statut, statut));
    }
    // Le menu envoie "... perso", mais dans la base statut_lecture vaut "à commencer", "en cours" ou "terminé"
    if (statut === "à commencer perso") {
        conditions.push(eq(suiviTable.statut_lecture, "à commencer"));
    }
    if (statut === "en cours perso") {
        conditions.push(eq(suiviTable.statut_lecture, "en cours"));
    }
    if (statut === "terminéPerso") {
        conditions.push(eq(suiviTable.statut_lecture, "terminé"));
    }
    if (genre) {
        // Les genres sont dans la table OeuvreGenre : on cherche d'abord les oeuvres qui ont ce genre
        const liens = await db.select().from(oeuvreGenreTable).where(eq(oeuvreGenreTable.genre_id, Number(genre)));
        const ids = [];
        for (const lien of liens) {
            ids.push(lien.oeuvre_id);
        }
        conditions.push(inArray(oeuvreTable.id, ids));
    }

    // Ordre d'affichage (par titre si rien n'est choisi)
    let ordre = asc(oeuvreTable.titre);
    if (tri === "note") {
        ordre = desc(oeuvreTable.note_moyenne);
    }
    if (tri === "annee") {
        ordre = desc(oeuvreTable.annee_sortie);
    }
    if (tri === "notePerso")
    {
        ordre = desc(suiviTable.note_perso);
    }

    const conditionsFavori = [].concat(conditions);
    const conditionsAutre = [].concat(conditions);

    conditionsFavori.push(eq(suiviTable.favori, true));
    conditionsAutre.push(eq(suiviTable.favori, false));

    // and(...conditions) = toutes les conditions doivent être vraies (sans condition = toutes les oeuvres)
    const oeuvresFavori = await db.select(getTableColumns(oeuvreTable)).from(oeuvreTable).innerJoin(suiviTable, eq(suiviTable.oeuvre_id, oeuvreTable.id)).where(and(...conditionsFavori)).orderBy(ordre);

    // and(...conditions) = toutes les conditions doivent être vraies (sans condition = toutes les oeuvres)
    const oeuvresAutre = await db.select(getTableColumns(oeuvreTable)).from(oeuvreTable).innerJoin(suiviTable, eq(suiviTable.oeuvre_id, oeuvreTable.id)).where(and(...conditionsAutre)).orderBy(ordre);

    // Tous les genres, pour remplir le menu de la page
    const genres = await db.select().from(genreTable).orderBy(asc(genreTable.nom));

    res.json({ oeuvresFavori: oeuvresFavori, oeuvresAutre: oeuvresAutre, genres: genres });
});

// Une oeuvre avec son créateur, sa franchise, ses genres et les autres oeuvres de la même franchise
app.get("/api/oeuvres/:id", async (req, res) => {
    const id = Number(req.params.id);

    // select renvoie toujours une liste, on prend le 1er élément
    const resultat = await db.select().from(oeuvreTable).where(eq(oeuvreTable.id, id));
    const oeuvre = resultat[0];
    if (!oeuvre) {
        return res.status(404).json({ erreur: "Oeuvre introuvable" });
    }

    const createurs = await db.select().from(createurTable).where(eq(createurTable.id, oeuvre.createur_id));
    const createur = createurs[0];

    // La franchise peut être vide
    let franchise = null;
    let memeFranchise = [];
    if (oeuvre.franchise_id) {
        const franchises = await db.select().from(franchiseTable).where(eq(franchiseTable.id, oeuvre.franchise_id));
        franchise = franchises[0];

        // Les oeuvres de la même franchise, sauf celle qu'on regarde (ne = "pas égal")
        memeFranchise = await db
            .select()
            .from(oeuvreTable)
            .where(and(eq(oeuvreTable.franchise_id, oeuvre.franchise_id), ne(oeuvreTable.id, id)));
    }

    // Les genres : on relie OeuvreGenre à Genre pour avoir leurs noms
    const genres = await db
        .select({ id: genreTable.id, nom: genreTable.nom })
        .from(oeuvreGenreTable)
        .innerJoin(genreTable, eq(oeuvreGenreTable.genre_id, genreTable.id))
        .where(eq(oeuvreGenreTable.oeuvre_id, id))
        .orderBy(asc(genreTable.nom));

    // Le suivi de l'utilisateur pour cette oeuvre (null = elle n'est pas dans sa liste)
    const suivi = await trouverSuivi(id);

    res.json({
        oeuvre: oeuvre,
        createur: createur,
        franchise: franchise,
        genres: genres,
        memeFranchise: memeFranchise,
        suivi: suivi
    });
});

// Un créateur avec toutes ses oeuvres
app.get("/api/createurs/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    // select renvoie toujours une liste, on prend le 1er élément
    const resultat = await db.select().from(createurTable).where(eq(createurTable.id, id));
    const createur = resultat[0];
    if (!createur) {
        return res.status(404).json({ erreur: "Créateur introuvable" });
    }

    // Toutes les oeuvres qui ont ce créateur, de la plus récente à la plus ancienne
    const oeuvres = await db
        .select()
        .from(oeuvreTable)
        .where(eq(oeuvreTable.createur_id, id))
        .orderBy(desc(oeuvreTable.annee_sortie));

    res.json({ createur: createur, oeuvres: oeuvres });
});

app.get("/api/franchise/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    // Récupère la franchise
    const resultat = await db
        .select()
        .from(franchiseTable)
        .where(eq(franchiseTable.id, id));

    const franchise = resultat[0];

    if (!franchise) {
        return res.status(404).json({ erreur: "Franchise introuvable" });
    }

    // Récupère les œuvres associées à cette franchise
    const oeuvres = await db
        .select()
        .from(oeuvreTable)
        .where(eq(oeuvreTable.franchise_id, id));

    res.json({
        franchise: franchise,
        oeuvres: oeuvres
    });
});

async function demarrer() {
    // SQLite vérifie pas les clés étrangères si on lui demande pas
    await db.run(sql`PRAGMA foreign_keys = ON`);
    await seed();
    app.listen(PORT, () => {
        console.log("Serveur lancé sur http://localhost:" + PORT);
    });
}

demarrer();
