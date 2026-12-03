// Page d'un créateur : /createur?id=2
// On lit l'id dans l'adresse, puis on demande les infos au serveur avec /api/createurs/2

const message = document.getElementById("message");

// Récupère le "2" de "/createur?id=2"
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
function afficherCreateur(donnees) {
    const createur = donnees.createur;
    const oeuvres = donnees.oeuvres;

    document.title = createur.nom + " - WatchIt";

    document.getElementById("nom").textContent = createur.nom;
    document.getElementById("type").textContent = createur.type;
    document.getElementById("pays").textContent = createur.pays;
    document.getElementById("nb-oeuvres").textContent = oeuvres.length;

    // Bouton "Modifier" : il mène au formulaire pré-rempli
    document.getElementById("lien-modifier").href = "/createur/modifier?id=" + createur.id;

    // Bouton "Supprimer" : on demande confirmation, et le serveur refuse s'il a encore des oeuvres
    document.getElementById("bouton-supprimer").addEventListener("click", async () => {
        const zoneErreur = document.getElementById("erreur-suppression");
        zoneErreur.textContent = "";

        // confirm() renvoie false si on clique sur "Annuler"
        if (!confirm("Supprimer le créateur « " + createur.nom + " » ?")) {
            return;
        }

        try {
            const reponse = await fetch("/api/createurs/" + id, { method: "DELETE" });
            const resultat = await reponse.json();

            // 409 = il a encore des oeuvres : le serveur explique lesquelles dans "erreur"
            if (!reponse.ok) {
                zoneErreur.textContent = resultat.erreur;
                return;
            }

            // Le créateur n'existe plus : on retourne à la liste
            window.location.href = "/createurs";
        } catch (erreur) {
            zoneErreur.textContent = "Impossible de supprimer ce créateur, réessaie plus tard.";
        }
    });

    // Les oeuvres du créateur (la section reste cachée s'il n'en a aucune)
    if (oeuvres.length > 0) {
        const grille = document.getElementById("oeuvres");
        for (const oeuvre of oeuvres) {
            grille.append(creerCarte(oeuvre));
        }
        document.getElementById("section-oeuvres").hidden = false;
    }

    // On cache "Chargement..." et on montre la fiche
    message.hidden = true;
    document.getElementById("createur").hidden = false;
}

async function chargerCreateur() {
    if (!id) {
        message.textContent = "Aucun créateur demandé.";
        return;
    }

    try {
        const reponse = await fetch("/api/createurs/" + id);

        // 404 = le serveur n'a pas trouvé le créateur
        if (reponse.status === 404) {
            message.textContent = "Ce créateur n'existe pas.";
            return;
        }

        const donnees = await reponse.json();
        afficherCreateur(donnees);
    } catch (erreur) {
        message.textContent = "Impossible de charger le créateur, réessaie plus tard.";
    }
}

chargerCreateur();
