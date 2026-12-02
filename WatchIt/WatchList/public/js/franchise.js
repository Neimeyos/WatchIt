// On lit l'id dans l'adresse, puis on demande les infos au serveur avec /api/franchise/:id

const message = document.getElementById("message");

// Récupère lid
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
function afficherFranchise(donnees) {
    const franchise = donnees.franchise;
    const oeuvres = donnees.oeuvres;

    document.title = franchise.nom + " - WatchIt";

    document.getElementById("nom").textContent = franchise.nom;
    document.getElementById("description-franchise").textContent = franchise.description;

    // Les oeuvres de la franchise
    if (oeuvres.length > 0) {
        const grille = document.getElementById("oeuvres");

        for (const oeuvre of oeuvres) {
            grille.append(creerCarte(oeuvre));
        }

        document.getElementById("section-oeuvres").hidden = false;
    }

    // On cache le chargement et on montre la fiche
    message.hidden = true;
    document.getElementById("createur").hidden = false;
}

async function chargerFranchise() {
    console.log("ID récupéré :", id);

    try {
        const reponse = await fetch("/api/franchise/" + id);

        console.log("Statut HTTP :", reponse.status);

        const donnees = await reponse.json();

        console.log("Données reçues :", donnees);

        if (reponse.status === 404) {
            message.textContent = "Cette franchise n'existe pas.";
            return;
        }

        if (!reponse.ok) {
            message.textContent = "Une erreur est survenue.";
            return;
        }

        afficherFranchise(donnees);

    } catch (erreur) {
        console.error("Erreur :", erreur);
        message.textContent = "Impossible de charger la franchise, réessaie plus tard.";
    }
}
chargerFranchise();
