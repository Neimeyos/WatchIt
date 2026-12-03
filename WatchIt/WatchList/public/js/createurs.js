// Page liste des créateurs : /createurs
// On demande tous les créateurs au serveur avec /api/createurs (déjà triés par nom)

const message = document.getElementById("message");
const liste = document.getElementById("liste-createurs");

// Crée la ligne d'un créateur : un lien vers sa page, avec son type, son pays et son nombre d'oeuvres
function creerLigne(createur) {
    const ligne = document.createElement("li");

    const lien = document.createElement("a");
    lien.href = "/createur?id=" + createur.id;
    lien.textContent = createur.nom;

    // "1 oeuvre" ou "3 oeuvres"
    let texteOeuvres = createur.nbOeuvres + " oeuvres";
    if (createur.nbOeuvres <= 1) {
        texteOeuvres = createur.nbOeuvres + " oeuvre";
    }

    const infos = document.createElement("span");
    infos.textContent = createur.type + " · " + createur.pays + " · " + texteOeuvres;

    ligne.append(lien, infos);
    return ligne;
}

async function chargerCreateurs() {
    try {
        const reponse = await fetch("/api/createurs");
        const donnees = await reponse.json();

        if (donnees.createurs.length === 0) {
            message.textContent = "Aucun créateur pour le moment.";
            return;
        }

        for (const createur of donnees.createurs) {
            liste.append(creerLigne(createur));
        }
        message.hidden = true;
    } catch (erreur) {
        message.textContent = "Impossible de charger les créateurs, réessaie plus tard.";
    }
}

chargerCreateurs();
