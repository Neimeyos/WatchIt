// Formulaire d'une oeuvre, pour la créer ou la modifier
// - /oeuvre/nouvelle          : formulaire vide, on fait un POST /api/oeuvres
// - /oeuvre/modifier?id=3     : formulaire pré-rempli, on fait un PUT /api/oeuvres/3

const message = document.getElementById("message");
const formulaire = document.getElementById("form-oeuvre");
const zoneErreur = document.getElementById("erreur");

// S'il y a un id dans l'adresse, on modifie cette oeuvre, sinon on en crée une
const parametres = new URLSearchParams(window.location.search);
const id = parametres.get("id");
const modeModification = id !== null;

// Ajoute une <option> dans un <select>
function ajouterOption(select, valeur, texte) {
    const option = document.createElement("option");
    option.value = valeur;
    option.textContent = texte;
    select.append(option);
}

// Remplit les menus créateur / franchise et les cases des genres
function remplirChoix(donnees) {
    const choixCreateur = document.getElementById("createur");
    for (const createur of donnees.createurs) {
        ajouterOption(choixCreateur, createur.id, createur.nom + " (" + createur.type + ")");
    }

    const choixFranchise = document.getElementById("franchise");
    for (const franchise of donnees.franchises) {
        ajouterOption(choixFranchise, franchise.id, franchise.nom);
    }

    // Une case à cocher par genre
    const zoneGenres = document.getElementById("genres");
    for (const genre of donnees.genres) {
        const label = document.createElement("label");
        label.className = "case";

        const caseGenre = document.createElement("input");
        caseGenre.type = "checkbox";
        caseGenre.name = "genres";
        caseGenre.value = genre.id;

        label.append(caseGenre, " " + genre.nom);
        zoneGenres.append(label);
    }
}

// Pré-remplit le formulaire avec l'oeuvre à modifier
function remplirOeuvre(donnees) {
    const oeuvre = donnees.oeuvre;

    document.title = "Modifier " + oeuvre.titre + " - WatchIt";
    document.getElementById("titre-page").textContent = "Modifier " + oeuvre.titre + " (" + oeuvre.type + ")";
    document.getElementById("bouton-enregistrer").textContent = "Enregistrer les modifications";
    document.getElementById("lien-annuler").href = "/oeuvre?id=" + oeuvre.id;

    // Les champs simples : le name de l'input est le même que la colonne de la base
    const champs = ["titre", "type", "description", "image_url", "statut", "nb_total", "annee_sortie", "note_moyenne", "mis_en_avant"];
    for (const champ of champs) {
        // ?? "" : si la valeur est null dans la base, le champ reste vide
        formulaire.elements[champ].value = oeuvre[champ] ?? "";
    }

    formulaire.elements["createur_id"].value = oeuvre.createur_id;
    formulaire.elements["franchise_id"].value = oeuvre.franchise_id ?? "";
    formulaire.elements["a_consommer"].checked = oeuvre.a_consommer === 1;

    // On coche les genres que l'oeuvre a déjà
    const idsGenres = [];
    for (const genre of donnees.genres) {
        idsGenres.push(String(genre.id));
    }
    for (const caseGenre of document.querySelectorAll("#genres input")) {
        caseGenre.checked = idsGenres.includes(caseGenre.value);
    }
}

// Rassemble les valeurs du formulaire dans un objet à envoyer au serveur
function lireFormulaire() {
    const genres = [];
    for (const caseGenre of document.querySelectorAll("#genres input:checked")) {
        genres.push(Number(caseGenre.value));
    }

    return {
        titre: formulaire.elements["titre"].value,
        type: formulaire.elements["type"].value,
        createur_id: formulaire.elements["createur_id"].value,
        franchise_id: formulaire.elements["franchise_id"].value,
        genres: genres,
        description: formulaire.elements["description"].value,
        image_url: formulaire.elements["image_url"].value,
        statut: formulaire.elements["statut"].value,
        nb_total: formulaire.elements["nb_total"].value,
        annee_sortie: formulaire.elements["annee_sortie"].value,
        note_moyenne: formulaire.elements["note_moyenne"].value,
        mis_en_avant: formulaire.elements["mis_en_avant"].value,
        a_consommer: formulaire.elements["a_consommer"].checked,
    };
}

formulaire.addEventListener("submit", async (evenement) => {
    // Empêche le formulaire de recharger la page
    evenement.preventDefault();
    zoneErreur.textContent = "";

    // Création : POST /api/oeuvres, modification : PUT /api/oeuvres/3
    let url = "/api/oeuvres";
    let methode = "POST";
    if (modeModification) {
        url = "/api/oeuvres/" + id;
        methode = "PUT";
    }

    try {
        const reponse = await fetch(url, {
            method: methode,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(lireFormulaire()),
        });
        const resultat = await reponse.json();

        // 400 = le serveur a refusé une valeur, il explique pourquoi dans "erreur"
        if (!reponse.ok) {
            zoneErreur.textContent = resultat.erreur;
            return;
        }

        // C'est enregistré : on va sur la page de l'oeuvre
        window.location.href = "/oeuvre?id=" + resultat.id;
    } catch (erreur) {
        zoneErreur.textContent = "Impossible d'enregistrer, réessaie plus tard.";
    }
});

async function chargerFormulaire() {
    try {
        // Les listes pour les menus, dans tous les cas
        const reponseChoix = await fetch("/api/formulaire-oeuvre");
        remplirChoix(await reponseChoix.json());

        // En modification, on charge aussi l'oeuvre
        if (modeModification) {
            const reponseOeuvre = await fetch("/api/oeuvres/" + id);
            if (reponseOeuvre.status === 404) {
                message.textContent = "Cette oeuvre n'existe pas.";
                return;
            }
            remplirOeuvre(await reponseOeuvre.json());
        }

        message.hidden = true;
        formulaire.hidden = false;
    } catch (erreur) {
        message.textContent = "Impossible de charger le formulaire, réessaie plus tard.";
    }
}

chargerFormulaire();
