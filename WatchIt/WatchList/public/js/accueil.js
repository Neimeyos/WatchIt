// Page d'accueil : affiche les oeuvres "À la une"

const zone_accueil = document.getElementById("a-la-une");

const zone_consommation = document.getElementById("a-consommer");

const zone_favori = document.getElementById("o-favori");


// Crée la carte d'une oeuvre (image + titre + infos)
// On utilise textContent (et pas innerHTML) pour que du texte ne puisse pas ajouter du HTML dans la page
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
    infos.textContent = oeuvre.type + " · " + oeuvre.mis_en_avant + " vote(s)";

    carte.append(image, titre, infos);
    return carte;
}

function creerCarteAConsommer(oeuvre) {
    const carte = document.createElement("a");
    carte.className = "carte";
    carte.href = "/oeuvre?id=" + oeuvre.id;

    const image = document.createElement("img");
    image.src = oeuvre.image_url;
    image.alt = oeuvre.titre;

    const titre = document.createElement("h3");
    titre.textContent = oeuvre.titre;

    const infos = document.createElement("p");
    infos.textContent = oeuvre.type;

    carte.append(image, titre, infos);
    return carte;
}

// Fonction asyncrone qui gère de charger la page d'accueil, aka la rubrique "à la une" et "A consommer d'urgence"
async function chargerAccueil() {
    try {
        // Ici on va récupérer le résultat de la requete SQL qui se trouve dans /api/accueil
        // on peut retrouver le code dans index.js si vous voulez aller voir

        const reponse = await fetch("/api/accueil");
        const donnees = await reponse.json();
        const oeuvres = donnees.aLaUne;

        zone_accueil.innerHTML = "";

        if (oeuvres.length === 0 ) {
            zone_accueil.innerHTML = '<p class="message">Aucune oeuvre mise en avant pour le moment.</p>';
            return;
        }

        for (const oeuvre of oeuvres) {
            zone_accueil.append(creerCarte(oeuvre));
        }
    } catch (erreur) {
        zone_accueil.innerHTML = '<p class="message">Impossible de charger les oeuvres, réessaie plus tard.</p>';
    }

    try {
        /*/api/accueilFavori */
        const reponseOeuvreFavori = await fetch("/api/accueilFavori");
        const donneesFavori = await reponseOeuvreFavori.json();
        const oeuvresFavori = donneesFavori.Favori;

        zone_favori.innerHTML = "";

        if (oeuvresFavori.length === 0 ) {
            zone_favori.innerHTML = '<p class="message">Aucune oeuvre mise en avant pour le moment.</p>';
            return;
        }

        for (const oeuvre of oeuvresFavori) {
            zone_favori.append(creerCarteAConsommer(oeuvre));
        }
    } catch (erreur){
        zone_favori.innerHTML = '<p class="message"> Impossible de charger les oeuvres, réessaie plus tard. </p>' + toString(erreur);     
    }

    try {
        const reponseOeuvreAVoir = await fetch("/api/accueilAConsommer");
        const donneesAVoir = await reponseOeuvreAVoir.json();
        const oeuvresAVoir = donneesAVoir.aConsommer;

        zone_consommation.innerHTML = "";

        if (oeuvresAVoir.length === 0 ) {
            zone_consommation.innerHTML = '<p class="message">Aucune oeuvre mise en avant pour le moment.</p>';
            return;
        }

        for (const oeuvre of oeuvresAVoir) {
            zone_consommation.append(creerCarteAConsommer(oeuvre));
        }
    } catch (erreur){
        zone_consommation.innerHTML = '<p class="message"> Impossible de charger les oeuvres, réessaie plus tard. </p>' + toString(erreur);     
    }

}



chargerAccueil();
