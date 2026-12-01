const express = require("express");
const path = require("path");
const { sql, desc, gt, eq, and, ne, asc, like, inArray } = require("drizzle-orm");
const db = require("./db");
const { oeuvreTable, createurTable, franchiseTable, genreTable, oeuvreGenreTable } = require("./db/schema");
const seed = require("./db/seed");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// public/css/style.css -> /css/style.css
app.use(express.static(path.join(__dirname, "public")));

const page = (dossier, fichier) => path.join(__dirname, "pages", dossier, fichier);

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
        .select({
            id: oeuvreTable.id,
            titre: oeuvreTable.titre,
            type: oeuvreTable.type,
            image_url: oeuvreTable.image_url,
            mis_en_avant: oeuvreTable.mis_en_avant,
        })
        .from(oeuvreTable)
        .where(gt(oeuvreTable.mis_en_avant, 0))
        .orderBy(desc(oeuvreTable.mis_en_avant))
        .limit(5);
    res.json({ aLaUne });
});

// "IS NULL" en premier = les oeuvres sans note / sans année vont à la fin
const TRIS = {
    titre: [asc(oeuvreTable.titre), asc(oeuvreTable.type)],
    note: [sql`${oeuvreTable.note_moyenne} IS NULL`, desc(oeuvreTable.note_moyenne)],
    annee: [sql`${oeuvreTable.annee_sortie} IS NULL`, desc(oeuvreTable.annee_sortie)],
};

// Catalogue
// ex : /api/catalogue?q=naruto&type=anime&genre=1&statut=terminé&tri=note
app.get("/api/catalogue", async (req, res) => {
    const { q, type, genre, statut, tri } = req.query;

    // Une condition par filtre rempli
    const conditions = [];
    if (q) conditions.push(like(oeuvreTable.titre, `%${q}%`));
    if (type) conditions.push(eq(oeuvreTable.type, type));
    if (statut) conditions.push(eq(oeuvreTable.statut, statut));
    if (genre) {
        // Le genre est dans la table de liaison OeuvreGenre : on garde les oeuvres dont l'id y est
        const avecCeGenre = db
            .select({ id: oeuvreGenreTable.oeuvre_id })
            .from(oeuvreGenreTable)
            .where(eq(oeuvreGenreTable.genre_id, Number(genre)));
        conditions.push(inArray(oeuvreTable.id, avecCeGenre));
    }

    const oeuvres = await db
        .select({
            id: oeuvreTable.id,
            titre: oeuvreTable.titre,
            type: oeuvreTable.type,
            image_url: oeuvreTable.image_url,
            annee_sortie: oeuvreTable.annee_sortie,
            note_moyenne: oeuvreTable.note_moyenne,
        })
        .from(oeuvreTable)
        .where(and(...conditions)) // sans condition = toutes les oeuvres
        .orderBy(...(TRIS[tri] ?? TRIS.titre));

    // Pour remplir le menu des genres de la page
    const genres = await db.select().from(genreTable).orderBy(asc(genreTable.nom));

    res.json({ oeuvres, genres });
});

// Une oeuvre avec son créateur, sa franchise, ses genres et les autres oeuvres de la franchise
app.get("/api/oeuvres/:id", async (req, res) => {
    const id = Number(req.params.id);
    const [oeuvre] = await db.select().from(oeuvreTable).where(eq(oeuvreTable.id, id));
    if (!oeuvre) return res.status(404).json({ erreur: "Oeuvre introuvable" });

    const [createur] = await db.select().from(createurTable).where(eq(createurTable.id, oeuvre.createur_id));

    let franchise = null;
    let memeFranchise = [];
    if (oeuvre.franchise_id) {
        [franchise] = await db.select().from(franchiseTable).where(eq(franchiseTable.id, oeuvre.franchise_id));
        // Même franchise mais pas l'oeuvre elle-même
        memeFranchise = await db
            .select({ id: oeuvreTable.id, titre: oeuvreTable.titre, type: oeuvreTable.type, image_url: oeuvreTable.image_url })
            .from(oeuvreTable)
            .where(and(eq(oeuvreTable.franchise_id, oeuvre.franchise_id), ne(oeuvreTable.id, id)));
    }

    // Jointure OeuvreGenre -> Genre pour avoir les noms des genres
    const genres = await db
        .select({ id: genreTable.id, nom: genreTable.nom })
        .from(oeuvreGenreTable)
        .innerJoin(genreTable, eq(oeuvreGenreTable.genre_id, genreTable.id))
        .where(eq(oeuvreGenreTable.oeuvre_id, id))
        .orderBy(asc(genreTable.nom));

    res.json({ oeuvre, createur, franchise, genres, memeFranchise });
});

async function demarrer() {
    // SQLite vérifie pas les clés étrangères si on lui demande pas
    await db.run(sql`PRAGMA foreign_keys = ON`);
    await seed();
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

demarrer();
