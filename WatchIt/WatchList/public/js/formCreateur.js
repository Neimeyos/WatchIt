// Formulaire d'un créateur, pour le créer ou le modifier
// - /createur/nouveau          : formulaire vide, on fait un POST /api/createurs
// - /createur/modifier?id=2    : formulaire pré-rempli, on fait un PUT /api/createurs/2

const message = document.getElementById("message");
const formulaire = document.getElementById("form-createur");
const zoneErreur = document.getElementById("erreur");

// S'il y a un id dans l'adresse, on modifie ce créateur, sinon on en crée un
const parametres = new URLSearchParams(window.location.search);
const id = parametres.get("id");
const modeModification = id !== null;

// Pré-remplit le formulaire avec le créateur à modifier
function remplirCreateur(createur) {
    document.title = "Modifier " + createur.nom + " - WatchIt";
    document.getElementById("titre-page").textContent = "Modifier " + createur.nom;
    document.getElementById("bouton-enregistrer").textContent = "Enregistrer les modifications";
    document.getElementById("lien-annuler").href = "/createur?id=" + createur.id;

    formulaire.elements["nom"].value = createur.nom;
    formulaire.elements["type"].value = createur.type;
    formulaire.elements["pays"].value = createur.pays;
}

formulaire.addEventListener("submit", async (evenement) => {
    // Empêche le formulaire de recharger la page
    evenement.preventDefault();
    zoneErreur.textContent = "";

    // Création : POST /api/createurs, modification : PUT /api/createurs/2
    let url = "/api/createurs";
    let methode = "POST";
    if (modeModification) {
        url = "/api/createurs/" + id;
        methode = "PUT";
    }

    try {
        const reponse = await fetch(url, {
            method: methode,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                nom: formulaire.elements["nom"].value,
                type: formulaire.elements["type"].value,
                pays: formulaire.elements["pays"].value,
            }),
        });
        const resultat = await reponse.json();

        // 400 = le serveur a refusé une valeur, il explique pourquoi dans "erreur"
        if (!reponse.ok) {
            zoneErreur.textContent = resultat.erreur;
            return;
        }

        // C'est enregistré : on va sur la page du créateur
        window.location.href = "/createur?id=" + resultat.id;
    } catch (erreur) {
        zoneErreur.textContent = "Impossible d'enregistrer, réessaie plus tard.";
    }
});

async function chargerFormulaire() {
    // En création, il n'y a rien à charger
    if (!modeModification) {
        message.hidden = true;
        formulaire.hidden = false;
        return;
    }

    try {
        const reponse = await fetch("/api/createurs/" + id);
        if (!reponse.ok) {
            message.textContent = "Ce créateur n'existe pas.";
            return;
        }
        const donnees = await reponse.json();
        remplirCreateur(donnees.createur);

        message.hidden = true;
        formulaire.hidden = false;
    } catch (erreur) {
        message.textContent = "Impossible de charger le formulaire, réessaie plus tard.";
    }
}

chargerFormulaire();
