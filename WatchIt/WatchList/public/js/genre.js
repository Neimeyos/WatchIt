// Page d'un genre : /genre?id=1
// On lit l'id dans l'adresse, puis on demande les infos au serveur avec /api/genres/1

const message = document.getElementById("message");

// Récupère le "1" de "/genre?id=1"
const parametres = new URLSearchParams(window.location.search);
const id = parametres.get("id");

// Crée la carte d'une oeuvre (image + titre + type et année)
function creerCarte(oeuvre) {
    const carte = document.createElement("a");
    carte.className = "carte";
    carte.href = "/oeuvre?id=" + oeuvre.id;

    const image = document.createElement("img");
    image.src = oeuvre.image_url;
    image.alt = oeuvre.titre;

    const titre = document.createElement("h3");
    titre.textContent = oeuvre.titre;

    const infos = document.createElement("p");
    if (oeuvre.annee_sortie) {
        infos.textContent = oeuvre.type + " · " + oeuvre.annee_sortie;
    } else {
        infos.textContent = oeuvre.type;
    }

    carte.append(image, titre, infos);
    return carte;
}

// Remplit la page avec les infos reçues du serveur
function afficherGenre(donnees) {
    const genre = donnees.genre;
    const oeuvres = donnees.oeuvres;

    document.title = genre.nom + " - WatchIt";
    document.getElementById("nom").textContent = genre.nom;

    // "1 oeuvre" ou "5 oeuvres"
    if (oeuvres.length === 1) {
        document.getElementById("nb-oeuvres").textContent = "1 oeuvre";
    } else {
        document.getElementById("nb-oeuvres").textContent = oeuvres.length + " oeuvres";
    }

    // Les oeuvres du genre (la section reste cachée s'il n'y en a aucune)
    if (oeuvres.length > 0) {
        const grille = document.getElementById("oeuvres");
        for (const oeuvre of oeuvres) {
            grille.append(creerCarte(oeuvre));
        }
        document.getElementById("section-oeuvres").hidden = false;
    }

    // On cache "Chargement..." et on montre la fiche
    message.hidden = true;
    document.getElementById("genre").hidden = false;
}

async function chargerGenre() {
    if (!id) {
        message.textContent = "Aucun genre demandé.";
        return;
    }

    try {
        const reponse = await fetch("/api/genres/" + id);

        // 404 = le serveur n'a pas trouvé le genre
        if (reponse.status === 404) {
            message.textContent = "Ce genre n'existe pas.";
            return;
        }

        const donnees = await reponse.json();
        afficherGenre(donnees);
    } catch (erreur) {
        message.textContent = "Impossible de charger le genre, réessaie plus tard.";
    }
}

chargerGenre();
