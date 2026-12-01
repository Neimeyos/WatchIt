// Page Catalogue : affiche les oeuvres avec des filtres (recherche, type, genre, statut, tri)

const champRecherche = document.getElementById("recherche");
const choixType = document.getElementById("type");
const choixGenre = document.getElementById("genre");
const choixStatut = document.getElementById("statut");
const choixTri = document.getElementById("tri");

const compteurFavori = document.getElementById("compteurFavori");
const resultatsFavori = document.getElementById("resultatsFavori");
const compteur = document.getElementById("compteur");
const resultats = document.getElementById("resultats");

// Crée la carte d'une oeuvre (image + titre + infos)
function creerCarte(oeuvre) {
    const carte = document.createElement("a");
    carte.className = "carte";
    carte.href = "/oeuvre?id=" + oeuvre.id;

    const image = document.createElement("img");
    image.src = oeuvre.image_url;
    image.alt = oeuvre.titre;

    const titre = document.createElement("h3");
    titre.textContent = oeuvre.titre;

    // Exemple : "anime · 2013 · ★ 8.58" (on met l'année et la note seulement si on les a)
    let texteInfos = oeuvre.type;
    if (oeuvre.annee_sortie) {
        texteInfos += " · " + oeuvre.annee_sortie;
    }
    if (oeuvre.note_moyenne) {
        texteInfos += " · ★ " + oeuvre.note_moyenne;
    }
    const infos = document.createElement("p");
    infos.textContent = texteInfos;

    carte.append(image, titre, infos);
    return carte;
}

// Remplit le menu des genres (on le fait une seule fois, au premier chargement)
function remplirGenres(genres) {
    for (const genre of genres) {
        const option = document.createElement("option");
        option.value = genre.id;
        option.textContent = genre.nom;
        choixGenre.append(option);
    }
}

async function chargerCatalogue() {
    // On met les filtres dans l'adresse : /api/catalogue?q=naruto&type=anime...
    // encodeURIComponent sert à gérer les espaces et les accents
    const url = "/api/cataloguePerso"
        + "?q=" + encodeURIComponent(champRecherche.value.trim())
        + "&type=" + choixType.value
        + "&genre=" + choixGenre.value
        + "&statut=" + encodeURIComponent(choixStatut.value)
        + "&tri=" + choixTri.value;

    try {
        const reponse = await fetch(url);
        const donnees = await reponse.json();

        // Le menu a déjà l'option "Tous les genres", donc s'il n'y a qu'1 option il faut le remplir
        if (choixGenre.options.length === 1) {
            remplirGenres(donnees.genres);
        }

        // On vide les anciens résultats puis on ajoute les nouveaux
        resultatsFavori.innerHTML = "";
        for (const oeuvre of donnees.oeuvresFavori) {
            resultatsFavori.append(creerCarte(oeuvre));
        }

        // On vide les anciens résultats puis on ajoute les nouveaux
        resultats.innerHTML = "";
        for (const oeuvre of donnees.oeuvresAutre) {
            resultats.append(creerCarte(oeuvre));
        }

        // Texte au-dessus des résultats
        const nombreFavori = donnees.oeuvresFavori.length;

        if (nombreFavori === 0) {
            compteurFavori.textContent = "Aucune oeuvre favorie ne correspond à ta recherche.";
        } else if (nombreFavori === 1) {
            compteurFavori.textContent = "1 oeuvre favorie";
        } else {
            compteurFavori.textContent = nombreFavori + " oeuvres favories";
        }

        // Texte au-dessus des résultats
        const nombre = donnees.oeuvresAutre.length;
        if (nombre === 0) {
            compteur.textContent = "Aucune oeuvre ne correspond à ta recherche.";
        } else if (nombre === 1) {
            compteur.textContent = "1 oeuvre";
        } else {
            compteur.textContent = nombre + " oeuvres";
        }
    } catch (erreur) {
        compteurFavori.textContent = "Impossible de charger le catalogue, réessaie plus tard.";
        compteur.textContent = "Impossible de charger le catalogue, réessaie plus tard.";
    }
}

// On recharge la liste dès qu'on tape une lettre ou qu'on change un filtre
champRecherche.addEventListener("input", chargerCatalogue);
choixType.addEventListener("change", chargerCatalogue);
choixGenre.addEventListener("change", chargerCatalogue);
choixStatut.addEventListener("change", chargerCatalogue);
choixTri.addEventListener("change", chargerCatalogue);

// Empêche la touche Entrée de recharger la page
document.getElementById("filtres").addEventListener("submit", function (evenement) {
    evenement.preventDefault();
});

chargerCatalogue();