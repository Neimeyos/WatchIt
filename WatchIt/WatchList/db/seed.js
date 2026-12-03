const db = require("./index");
const {
    createurTable,
    franchiseTable,
    genreTable,
    oeuvreTable,
    oeuvreGenreTable,
    utilisateurTable,
    suiviTable,
} = require("./schema");
const { hacherMotDePasse } = require("../services/motDePasse");

// Données de départ pour tester le site, écrites en dur.
// Ne fait rien si la base a déjà des oeuvres.

const createurs = [
    { id: 1, nom: "Eiichirō Oda", type: "auteur", pays: "Japon" },
    { id: 2, nom: "Masashi Kishimoto", type: "auteur", pays: "Japon" },
    { id: 3, nom: "Hajime Isayama", type: "auteur", pays: "Japon" },
    { id: 4, nom: "Chugong", type: "auteur", pays: "Corée du Sud" },
    { id: 5, nom: "SIU", type: "auteur", pays: "Corée du Sud" },
    { id: 6, nom: "Toei Animation", type: "studio", pays: "Japon" },
    { id: 7, nom: "Studio Pierrot", type: "studio", pays: "Japon" },
    { id: 8, nom: "Wit Studio", type: "studio", pays: "Japon" },
    { id: 9, nom: "A-1 Pictures", type: "studio", pays: "Japon" },
    { id: 10, nom: "Telecom Animation Film", type: "studio", pays: "Japon" },
];

const franchises = [
    { id: 1, nom: "One Piece", description: "Les aventures de Luffy et de son équipage à la recherche du trésor légendaire One Piece." },
    { id: 2, nom: "Naruto", description: "Le parcours de Naruto Uzumaki, jeune ninja qui rêve de devenir Hokage." },
    { id: 3, nom: "L'Attaque des Titans", description: "L'humanité se bat pour survivre face aux Titans, cachée derrière d'immenses murs." },
    { id: 4, nom: "Solo Leveling", description: "Sung Jin-Woo, le chasseur le plus faible du monde, devient le seul à pouvoir monter de niveau." },
    { id: 5, nom: "Tower of God", description: "Bam entre dans une Tour mystérieuse pour retrouver Rachel, la seule personne qu'il ait connue." },
];

const genres = [
    { id: 1, nom: "Action" },
    { id: 2, nom: "Aventure" },
    { id: 3, nom: "Fantasy" },
    { id: 4, nom: "Drame" },
    { id: 5, nom: "Comédie" },
    { id: 6, nom: "Mystère" },
    { id: 7, nom: "Surnaturel" },
    { id: 8, nom: "Horreur" },
];

// nb_total à null = série en cours, total pas encore connu
const oeuvres = [
    {
        id: 1, type: "manga", titre: "One Piece",
        description: "Gol D. Roger, le roi des pirates, révèle avant son exécution l'existence d'un immense trésor, le One Piece. Des années plus tard, Monkey D. Luffy prend la mer pour le trouver.",
        image_url: "https://cdn.myanimelist.net/images/manga/2/253146l.jpg",
        nb_total: null, statut: "en cours", annee_sortie: 1997, note_moyenne: 9.2, a_consommer: 0, mis_en_avant: 5,
        createur_id: 1, franchise_id: 1,
    },
    {
        id: 2, type: "anime", titre: "One Piece",
        description: "Monkey D. Luffy, un garçon au corps élastique, forme un équipage pour devenir le roi des pirates et trouver le One Piece.",
        image_url: "https://cdn.myanimelist.net/images/anime/1244/138851l.jpg",
        nb_total: null, statut: "en cours", annee_sortie: 1999, note_moyenne: 8.72, a_consommer: 0, mis_en_avant: 3,
        createur_id: 6, franchise_id: 1,
    },
    {
        id: 3, type: "manga", titre: "Naruto",
        description: "Rejeté par son village depuis sa naissance, Naruto Uzumaki s'entraîne sans relâche pour devenir Hokage et gagner le respect de tous.",
        image_url: "https://cdn.myanimelist.net/images/manga/3/249658l.jpg",
        nb_total: 700, statut: "terminé", annee_sortie: 1999, note_moyenne: 8.09, a_consommer: 0, mis_en_avant: 4,
        createur_id: 2, franchise_id: 2,
    },
    {
        id: 4, type: "anime", titre: "Naruto",
        description: "Douze ans après l'attaque du démon renard sur le village de Konoha, le jeune Naruto, qui porte la bête en lui, rêve de devenir le plus grand ninja.",
        image_url: "https://cdn.myanimelist.net/images/anime/1141/142503l.jpg",
        nb_total: 220, statut: "terminé", annee_sortie: 2002, note_moyenne: 8.03, a_consommer: 0, mis_en_avant: 0,
        createur_id: 7, franchise_id: 2,
    },
    {
        id: 5, type: "anime", titre: "Naruto Shippuden",
        description: "Deux ans et demi plus tard, Naruto revient à Konoha alors que l'organisation Akatsuki se rapproche de son but.",
        image_url: "https://cdn.myanimelist.net/images/anime/1565/111305l.jpg",
        nb_total: 500, statut: "terminé", annee_sortie: 2007, note_moyenne: 8.29, a_consommer: 1, mis_en_avant: 0,
        createur_id: 7, franchise_id: 2,
    },
    {
        id: 6, type: "manga", titre: "L'Attaque des Titans",
        description: "Des géants dévoreurs d'hommes ont presque exterminé l'humanité. Les survivants vivent derrière des murs, jusqu'au jour où un Titan colossal les franchit.",
        image_url: "https://cdn.myanimelist.net/images/manga/2/37846l.jpg",
        nb_total: 141, statut: "terminé", annee_sortie: 2009, note_moyenne: 8.56, a_consommer: 0, mis_en_avant: 2,
        createur_id: 3, franchise_id: 3,
    },
    {
        id: 7, type: "anime", titre: "L'Attaque des Titans",
        description: "Après la destruction de son village par les Titans, Eren Jäger jure de tous les éliminer et rejoint l'armée.",
        image_url: "https://cdn.myanimelist.net/images/anime/10/47347l.jpg",
        nb_total: 25, statut: "terminé", annee_sortie: 2013, note_moyenne: 8.58, a_consommer: 0, mis_en_avant: 0,
        createur_id: 8, franchise_id: 3,
    },
    {
        id: 8, type: "manhwa", titre: "Solo Leveling",
        description: "Des portails vers un monde de monstres sont apparus. Sung Jin-Woo, le chasseur le plus faible, reçoit un pouvoir unique : monter de niveau.",
        image_url: "https://cdn.myanimelist.net/images/manga/3/222295l.jpg",
        nb_total: 201, statut: "terminé", annee_sortie: 2018, note_moyenne: 8.54, a_consommer: 0, mis_en_avant: 4,
        createur_id: 4, franchise_id: 4,
    },
    {
        id: 9, type: "anime", titre: "Solo Leveling",
        description: "Après avoir survécu de justesse à un donjon mortel, Sung Jin-Woo découvre un mystérieux système qui le rend plus fort chaque jour.",
        image_url: "https://cdn.myanimelist.net/images/anime/1801/142390l.jpg",
        nb_total: 12, statut: "terminé", annee_sortie: 2024, note_moyenne: 8.12, a_consommer: 0, mis_en_avant: 0,
        createur_id: 9, franchise_id: 4,
    },
    {
        id: 10, type: "anime", titre: "Solo Leveling Saison 2 : Arise from the Shadow",
        description: "Jin-Woo devient de plus en plus puissant, mais garder ses pouvoirs secrets devient difficile face aux incidents qui se multiplient.",
        image_url: "https://cdn.myanimelist.net/images/anime/1448/147351l.jpg",
        nb_total: 13, statut: "terminé", annee_sortie: 2025, note_moyenne: 8.49, a_consommer: 1, mis_en_avant: 0,
        createur_id: 9, franchise_id: 4,
    },
    {
        id: 11, type: "manhwa", titre: "Tower of God",
        description: "Bam a toujours été seul jusqu'à sa rencontre avec Rachel. Quand elle entre dans la Tour, il la suit pour la retrouver.",
        image_url: "https://cdn.myanimelist.net/images/manga/2/223694l.jpg",
        nb_total: null, statut: "en cours", annee_sortie: 2010, note_moyenne: 8.33, a_consommer: 0, mis_en_avant: 0,
        createur_id: 5, franchise_id: 5,
    },
    {
        id: 12, type: "anime", titre: "Tower of God",
        description: "Bam pénètre dans la Tour et doit réussir une série d'épreuves dangereuses pour monter les étages et retrouver Rachel.",
        image_url: "https://cdn.myanimelist.net/images/anime/1702/106229l.jpg",
        nb_total: 13, statut: "terminé", annee_sortie: 2020, note_moyenne: 7.55, a_consommer: 1, mis_en_avant: 0,
        createur_id: 10, franchise_id: 5,
    },
];

// [id de l'oeuvre, [ids des genres]]
const genresParOeuvre = [
    [1, [1, 2, 3, 5]], [2, [1, 2, 3, 5]],
    [3, [1, 2, 3, 5]], [4, [1, 2, 3, 5]], [5, [1, 2, 3, 4]],
    [6, [1, 4, 6, 8]], [7, [1, 4, 6, 8]],
    [8, [1, 2, 3, 7]], [9, [1, 2, 3, 7]], [10, [1, 2, 3, 7]],
    [11, [1, 2, 3, 4, 6]], [12, [1, 2, 3, 4, 6]],
];

// Comptes de test, tous avec ce mot de passe
const MOT_DE_PASSE_TEST = "watchit123";
const pseudos = ["luffy_fan", "hokage", "eren_j", "hunter_s", "bam25"];

// [utilisateur_id, oeuvre_id, progression, statut_lecture, note_perso, favori]
const suivis = [
    [1, 1, 1120, "en cours", 10, true],
    [1, 2, 1100, "en cours", 9, false],
    [1, 8, 201, "terminé", 9, true],
    [2, 3, 700, "terminé", 9, true],
    [2, 4, 220, "terminé", 8, false],
    [2, 5, 250, "en cours", null, false],
    [3, 6, 141, "terminé", 10, true],
    [3, 7, 25, "terminé", 9, false],
    [3, 11, 400, "en cours", null, false],
    [4, 8, 120, "en cours", null, false],
    [4, 9, 12, "terminé", 8, true],
    [4, 10, 0, "à commencer", null, false],
    [5, 11, 650, "en cours", 9, true],
    [5, 12, 13, "terminé", 7, false],
    [5, 1, 0, "à commencer", null, false],
];

async function seed() {
    // Si la base a déjà des oeuvres, on ne fait rien
    const dejaLa = await db.select().from(oeuvreTable);
    if (dejaLa.length > 0) {
        console.log("Seed : la base contient déjà des données, rien à faire.");
        return;
    }

    // Les liens oeuvre <-> genre : [1, [1, 2]] devient { oeuvre_id: 1, genre_id: 1 } et { oeuvre_id: 1, genre_id: 2 }
    const liensGenres = [];
    for (const ligne of genresParOeuvre) {
        const oeuvreId = ligne[0];
        const genreIds = ligne[1];
        for (const genreId of genreIds) {
            liensGenres.push({ oeuvre_id: oeuvreId, genre_id: genreId });
        }
    }

    // Les comptes de test (le mot de passe est haché avant d'aller dans la base)
    const utilisateurs = [];
    for (let i = 0; i < pseudos.length; i++) {
        utilisateurs.push({
            id: i + 1,
            pseudo: pseudos[i],
            email: pseudos[i] + "@example.com",
            mot_de_passe: hacherMotDePasse(MOT_DE_PASSE_TEST),
        });
    }

    // Les suivis : on transforme chaque ligne du tableau en objet
    const lignesSuivi = [];
    for (const s of suivis) {
        lignesSuivi.push({
            utilisateur_id: s[0],
            oeuvre_id: s[1],
            progression: s[2],
            statut_lecture: s[3],
            note_perso: s[4],
            favori: s[5],
        });
    }

    // On insère tout. L'ordre compte : il faut les créateurs avant les oeuvres, les oeuvres avant les suivis, etc.
    // batch = tout ou rien : si une insertion plante, rien n'est gardé
    await db.batch([
        db.insert(createurTable).values(createurs),
        db.insert(franchiseTable).values(franchises),
        db.insert(genreTable).values(genres),
        db.insert(oeuvreTable).values(oeuvres),
        db.insert(oeuvreGenreTable).values(liensGenres),
        db.insert(utilisateurTable).values(utilisateurs),
        db.insert(suiviTable).values(lignesSuivi),
    ]);

    console.log("Seed terminé");
}

module.exports = seed;
