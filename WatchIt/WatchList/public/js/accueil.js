// Page d'accueil : affiche les oeuvres "À la une"

const zone = document.getElementById("a-la-une");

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

async function chargerAccueil() {
    try {
        const reponse = await fetch("/api/accueil");
        const donnees = await reponse.json();
        const oeuvres = donnees.aLaUne;

        zone.innerHTML = "";

        if (oeuvres.length === 0) {
            zone.innerHTML = '<p class="message">Aucune oeuvre mise en avant pour le moment.</p>';
            return;
        }

        for (const oeuvre of oeuvres) {
            zone.append(creerCarte(oeuvre));
        }
    } catch (erreur) {
        zone.innerHTML = '<p class="message">Impossible de charger les oeuvres, réessaie plus tard.</p>';
    }
}

chargerAccueil();
