const express = require("express");
const path = require("path");
const { sql, desc, gt, eq, and, ne, asc, like, inArray, getTableColumns, count } = require("drizzle-orm");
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

// Le même formulaire sert pour créer (/oeuvre/nouvelle) et modifier (/oeuvre/modifier?id=3)
app.get("/oeuvre/nouvelle", (req, res) => {
    res.sendFile(page("FormOeuvre", "FormOeuvre.html"));
});

app.get("/oeuvre/modifier", (req, res) => {
    res.sendFile(page("FormOeuvre", "FormOeuvre.html"));
});

app.get("/createurs", (req, res) => {
    res.sendFile(page("Createurs", "Createurs.html"));
});

// Le même formulaire sert pour créer (/createur/nouveau) et modifier (/createur/modifier?id=2)
app.get("/createur/nouveau", (req, res) => {
    res.sendFile(page("FormCreateur", "FormCreateur.html"));
});

app.get("/createur/modifier", (req, res) => {
    res.sendFile(page("FormCreateur", "FormCreateur.html"));
});

app.get("/createur", (req, res) => {
    res.sendFile(page("Createur", "Createur.html"));
});

app.get("/franchise", (req, res) => {
    res.sendFile(page("Franchise", "Franchise.html"));
});

app.get("/genre", (req, res) => {
    res.sendFile(page("Genre", "Genre.html"));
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

// Les oeuvres qui sont à consommer d'urgence
app.get("/api/accueilAConsommer", async (req, res) => {
        const aConsommer = await db
            .select()
            .from(oeuvreTable)
            .where(eq(oeuvreTable.a_consommer, 1))
            .orderBy(asc(oeuvreTable.titre));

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

// Enregistrer où l'utilisateur en est (épisode / chapitre) et son petit commentaire
// Exemple de body : { progression: 120, commentaire: "Arc de Marineford" }
app.patch("/api/oeuvres/:id/progression", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    const resultat = await db.select().from(oeuvreTable).where(eq(oeuvreTable.id, id));
    const oeuvre = resultat[0];
    if (!oeuvre) {
        return res.status(404).json({ erreur: "Oeuvre introuvable" });
    }

    // Number.isInteger refuse le texte, les nombres à virgule, etc.
    const progression = Number(req.body.progression);
    if (!Number.isInteger(progression) || progression < 0) {
        return res.status(400).json({ erreur: "La progression doit être un nombre entier positif" });
    }
    // On ne peut pas dépasser le total (s'il est connu)
    if (oeuvre.nb_total && progression > oeuvre.nb_total) {
        return res.status(400).json({ erreur: "La progression ne peut pas dépasser " + oeuvre.nb_total });
    }

    // Commentaire vide = null dans la base
    let commentaire = null;
    if (req.body.commentaire && req.body.commentaire.trim() !== "") {
        commentaire = req.body.commentaire.trim();
    }

    // Le statut de lecture suit la progression
    let statutLecture = "en cours";
    if (progression === 0) {
        statutLecture = "à commencer";
    }
    if (oeuvre.nb_total && progression === oeuvre.nb_total) {
        statutLecture = "terminé";
    }

    const valeurs = {
        progression: progression,
        commentaire: commentaire,
        statut_lecture: statutLecture,
        date_maj: new Date(),
    };

    const suivi = await trouverSuivi(id);
    if (suivi) {
        await db.update(suiviTable).set(valeurs).where(eq(suiviTable.id, suivi.id));
    } else {
        // Il ne suivait pas l'oeuvre : on crée sa ligne (elle arrive aussi dans "Ma liste")
        await db.insert(suiviTable).values({ utilisateur_id: UTILISATEUR_ID, oeuvre_id: id, ...valeurs });
    }

    res.json({ succes: true, progression: progression, commentaire: commentaire, statut_lecture: statutLecture });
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
            .where(and(eq(oeuvreTable.franchise_id, oeuvre.franchise_id), ne(oeuvreTable.id, id)))
            .orderBy(asc(oeuvreTable.annee_sortie), asc(oeuvreTable.titre));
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

    // Combien d'utilisateurs suivent cette oeuvre (affiché avant de la supprimer)
    const suivisTous = await db.select().from(suiviTable).where(eq(suiviTable.oeuvre_id, id));
    const nbSuivis = suivisTous.length;

    res.json({
        oeuvre: oeuvre,
        createur: createur,
        franchise: franchise,
        genres: genres,
        memeFranchise: memeFranchise,
        suivi: suivi,
        nbSuivis: nbSuivis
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
        .where(eq(oeuvreTable.franchise_id, id))
        .orderBy(asc(oeuvreTable.annee_sortie), asc(oeuvreTable.titre));

    res.json({
        franchise: franchise,
        oeuvres: oeuvres
    });
});

// ---------- Création / modification / suppression d'une oeuvre ----------

const TYPES_OEUVRE = ["anime", "manga", "manhwa"];
const STATUTS_OEUVRE = ["en cours", "terminé"];

// Transforme un champ du formulaire en nombre, ou null s'il est vide.
// Renvoie NaN si ce n'est pas un nombre valide (on le vérifie après).
function nombreOuNull(valeur) {
    if (valeur === undefined || valeur === null || valeur === "") {
        return null;
    }
    return Number(valeur);
}

// Lit et vérifie les champs d'une oeuvre envoyés par le formulaire.
// Renvoie { erreur: "..." } si quelque chose ne va pas, sinon { valeurs, genreIds }.
async function lireOeuvre(body) {
    const titre = (body.titre || "").trim();
    if (titre === "") {
        return { erreur: "Le titre est obligatoire." };
    }

    if (!TYPES_OEUVRE.includes(body.type)) {
        return { erreur: "Le type doit être anime, manga ou manhwa." };
    }

    // Le statut peut être vide (inconnu)
    let statut = null;
    if (body.statut) {
        if (!STATUTS_OEUVRE.includes(body.statut)) {
            return { erreur: "Le statut doit être \"en cours\" ou \"terminé\"." };
        }
        statut = body.statut;
    }

    const nbTotal = nombreOuNull(body.nb_total);
    if (nbTotal !== null && (!Number.isInteger(nbTotal) || nbTotal < 1)) {
        return { erreur: "Le nombre total doit être un entier positif (ou vide si inconnu)." };
    }

    const annee = nombreOuNull(body.annee_sortie);
    if (annee !== null && (!Number.isInteger(annee) || annee < 1900 || annee > 2100)) {
        return { erreur: "L'année de sortie doit être entre 1900 et 2100." };
    }

    const note = nombreOuNull(body.note_moyenne);
    if (note !== null && (isNaN(note) || note < 0 || note > 10)) {
        return { erreur: "La note moyenne doit être entre 0 et 10." };
    }

    const votes = nombreOuNull(body.mis_en_avant) || 0;
    if (!Number.isInteger(votes) || votes < 0) {
        return { erreur: "Le nombre de votes doit être un entier positif." };
    }

    // Le créateur est obligatoire et doit exister
    const createurId = Number(body.createur_id);
    const createurs = await db.select().from(createurTable).where(eq(createurTable.id, createurId));
    if (createurs.length === 0) {
        return { erreur: "Il faut choisir un créateur." };
    }

    // La franchise est facultative, mais si on en donne une elle doit exister
    const franchiseId = nombreOuNull(body.franchise_id);
    if (franchiseId !== null) {
        const franchises = await db.select().from(franchiseTable).where(eq(franchiseTable.id, franchiseId));
        if (franchises.length === 0) {
            return { erreur: "Cette franchise n'existe pas." };
        }
    }

    // Les genres : une liste d'ids, qui doivent tous exister
    let genreIds = [];
    if (Array.isArray(body.genres)) {
        for (const genreId of body.genres) {
            // includes : on ne garde pas deux fois le même genre
            if (!genreIds.includes(Number(genreId))) {
                genreIds.push(Number(genreId));
            }
        }
    }
    if (genreIds.length > 0) {
        const genresTrouves = await db.select().from(genreTable).where(inArray(genreTable.id, genreIds));
        if (genresTrouves.length !== genreIds.length) {
            return { erreur: "Un des genres choisis n'existe pas." };
        }
    }

    // L'image est obligatoire : toutes les cartes du site affichent l'image de l'oeuvre
    const imageUrl = (body.image_url || "").trim();
    if (!imageUrl.startsWith("http://") && !imageUrl.startsWith("https://")) {
        return { erreur: "Il faut une adresse d'image qui commence par http:// ou https://." };
    }

    // La description peut être vide
    let description = null;
    if (body.description && body.description.trim() !== "") {
        description = body.description.trim();
    }

    let aConsommer = 0;
    if (body.a_consommer) {
        aConsommer = 1;
    }

    return {
        valeurs: {
            titre: titre,
            type: body.type,
            description: description,
            image_url: imageUrl,
            nb_total: nbTotal,
            statut: statut,
            annee_sortie: annee,
            note_moyenne: note,
            a_consommer: aConsommer,
            mis_en_avant: votes,
            createur_id: createurId,
            franchise_id: franchiseId,
        },
        genreIds: genreIds,
    };
}

// Tout ce qu'il faut pour remplir les menus du formulaire (créateurs, franchises, genres), par ordre alphabétique
app.get("/api/formulaire-oeuvre", async (req, res) => {
    const createurs = await db.select().from(createurTable).orderBy(asc(createurTable.nom));
    const franchises = await db.select().from(franchiseTable).orderBy(asc(franchiseTable.nom));
    const genres = await db.select().from(genreTable).orderBy(asc(genreTable.nom));

    res.json({ createurs: createurs, franchises: franchises, genres: genres });
});

// Créer une oeuvre (F1)
app.post("/api/oeuvres", async (req, res) => {
    const resultat = await lireOeuvre(req.body);
    if (resultat.erreur) {
        return res.status(400).json({ erreur: resultat.erreur });
    }

    // returning() renvoie la ligne créée : on a besoin de son id pour les genres
    const nouvelles = await db.insert(oeuvreTable).values(resultat.valeurs).returning();
    const oeuvre = nouvelles[0];

    // Une ligne OeuvreGenre par genre coché
    for (const genreId of resultat.genreIds) {
        await db.insert(oeuvreGenreTable).values({ oeuvre_id: oeuvre.id, genre_id: genreId });
    }

    res.status(201).json({ succes: true, id: oeuvre.id });
});

// Modifier une oeuvre, tous ses champs et ses genres compris (F4 et F12)
app.put("/api/oeuvres/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    const existantes = await db.select().from(oeuvreTable).where(eq(oeuvreTable.id, id));
    if (existantes.length === 0) {
        return res.status(404).json({ erreur: "Oeuvre introuvable" });
    }

    const resultat = await lireOeuvre(req.body);
    if (resultat.erreur) {
        return res.status(400).json({ erreur: resultat.erreur });
    }

    // Pour les genres, le plus simple : on enlève tous les anciens liens puis on remet ceux qui sont cochés.
    // batch = tout ou rien : si une requête plante, aucune n'est gardée
    const requetes = [
        db.update(oeuvreTable).set(resultat.valeurs).where(eq(oeuvreTable.id, id)),
        db.delete(oeuvreGenreTable).where(eq(oeuvreGenreTable.oeuvre_id, id)),
    ];
    for (const genreId of resultat.genreIds) {
        requetes.push(db.insert(oeuvreGenreTable).values({ oeuvre_id: id, genre_id: genreId }));
    }
    await db.batch(requetes);

    res.json({ succes: true, id: id });
});

// Supprimer une oeuvre (F5), avec ses liens vers les genres et les suivis des utilisateurs
app.delete("/api/oeuvres/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    const existantes = await db.select().from(oeuvreTable).where(eq(oeuvreTable.id, id));
    if (existantes.length === 0) {
        return res.status(404).json({ erreur: "Oeuvre introuvable" });
    }

    // On supprime d'abord ce qui dépend de l'oeuvre, puis l'oeuvre elle-même
    await db.batch([
        db.delete(oeuvreGenreTable).where(eq(oeuvreGenreTable.oeuvre_id, id)),
        db.delete(suiviTable).where(eq(suiviTable.oeuvre_id, id)),
        db.delete(oeuvreTable).where(eq(oeuvreTable.id, id)),
    ]);

    res.json({ succes: true });
});

// ---------- Liste / création / modification / suppression d'un créateur ----------

const TYPES_CREATEUR = ["auteur", "studio"];

// Lit et vérifie les champs d'un créateur envoyés par le formulaire.
// Renvoie { erreur: "..." } si quelque chose ne va pas, sinon { valeurs }.
function lireCreateur(body) {
    const nom = (body.nom || "").trim();
    if (nom === "") {
        return { erreur: "Le nom est obligatoire." };
    }

    if (!TYPES_CREATEUR.includes(body.type)) {
        return { erreur: "Le type doit être auteur ou studio." };
    }

    const pays = (body.pays || "").trim();
    if (pays === "") {
        return { erreur: "Le pays est obligatoire." };
    }

    return { valeurs: { nom: nom, type: body.type, pays: pays } };
}

// Tous les créateurs, par ordre alphabétique, avec leur nombre d'oeuvres (F7)
app.get("/api/createurs", async (req, res) => {
    // count() + groupBy : une ligne par créateur avec le nombre de ses oeuvres.
    // leftJoin pour garder aussi les créateurs qui n'ont aucune oeuvre (ils auraient 0)
    const createurs = await db
        .select({
            id: createurTable.id,
            nom: createurTable.nom,
            type: createurTable.type,
            pays: createurTable.pays,
            nbOeuvres: count(oeuvreTable.id),
        })
        .from(createurTable)
        .leftJoin(oeuvreTable, eq(oeuvreTable.createur_id, createurTable.id))
        .groupBy(createurTable.id)
        .orderBy(asc(createurTable.nom));

    res.json({ createurs: createurs });
});

// Créer un créateur (F6)
app.post("/api/createurs", async (req, res) => {
    const resultat = lireCreateur(req.body);
    if (resultat.erreur) {
        return res.status(400).json({ erreur: resultat.erreur });
    }

    // returning() renvoie la ligne créée, pour connaître son id
    const nouveaux = await db.insert(createurTable).values(resultat.valeurs).returning();

    res.status(201).json({ succes: true, id: nouveaux[0].id });
});

// Modifier un créateur (F9). Ses oeuvres (relation 1-N) se changent depuis le formulaire de chaque oeuvre.
app.put("/api/createurs/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    const existants = await db.select().from(createurTable).where(eq(createurTable.id, id));
    if (existants.length === 0) {
        return res.status(404).json({ erreur: "Créateur introuvable" });
    }

    const resultat = lireCreateur(req.body);
    if (resultat.erreur) {
        return res.status(400).json({ erreur: resultat.erreur });
    }

    await db.update(createurTable).set(resultat.valeurs).where(eq(createurTable.id, id));

    res.json({ succes: true, id: id });
});

// Supprimer un créateur (F10)
// Une oeuvre a forcément un créateur : on refuse tant qu'il a encore des oeuvres
app.delete("/api/createurs/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    const existants = await db.select().from(createurTable).where(eq(createurTable.id, id));
    if (existants.length === 0) {
        return res.status(404).json({ erreur: "Créateur introuvable" });
    }

    const oeuvres = await db
        .select()
        .from(oeuvreTable)
        .where(eq(oeuvreTable.createur_id, id))
        .orderBy(asc(oeuvreTable.titre));

    if (oeuvres.length > 0) {
        // 409 = "conflit" : la demande est correcte, mais l'état de la base l'empêche
        const titres = [];
        for (const oeuvre of oeuvres) {
            titres.push(oeuvre.titre + " (" + oeuvre.type + ")");
        }
        return res.status(409).json({
            erreur: "Impossible de supprimer ce créateur : il a encore " + oeuvres.length + " oeuvre(s) : "
                + titres.join(", ") + ". Change d'abord leur créateur ou supprime-les.",
        });
    }

    await db.delete(createurTable).where(eq(createurTable.id, id));

    res.json({ succes: true });
});

// Un genre avec toutes ses oeuvres (l'autre côté de la relation N-N Oeuvre <-> Genre)
app.get("/api/genres/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({ erreur: "ID invalide" });
    }

    // select renvoie toujours une liste, on prend le 1er élément
    const resultat = await db.select().from(genreTable).where(eq(genreTable.id, id));
    const genre = resultat[0];
    if (!genre) {
        return res.status(404).json({ erreur: "Genre introuvable" });
    }

    // Les oeuvres de ce genre : on passe par la table de liaison OeuvreGenre, par titre
    const oeuvres = await db
        .select(getTableColumns(oeuvreTable))
        .from(oeuvreGenreTable)
        .innerJoin(oeuvreTable, eq(oeuvreGenreTable.oeuvre_id, oeuvreTable.id))
        .where(eq(oeuvreGenreTable.genre_id, id))
        .orderBy(asc(oeuvreTable.titre), asc(oeuvreTable.type));

    res.json({ genre: genre, oeuvres: oeuvres });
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
