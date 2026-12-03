// Page d'une oeuvre : /oeuvre?id=3
// On lit l'id dans l'adresse, puis on demande les infos au serveur avec /api/oeuvres/3

const message = document.getElementById("message");

// Récupère le "3" de "/oeuvre?id=3"
const parametres = new URLSearchParams(window.location.search);
const id = parametres.get("id");

// Crée un lien <a> (pour le créateur et la franchise)
function creerLien(url, texte) {
    const lien = document.createElement("a");
    lien.href = url;
    lien.textContent = texte;
    return lien;
}

// Crée la carte d'une oeuvre de la même franchise (image + titre + type)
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
    infos.textContent = oeuvre.type;

    carte.append(image, titre, infos);
    return carte;
}

// Remplit la page avec les infos reçues du serveur
function afficherOeuvre(donnees) {
    const oeuvre = donnees.oeuvre;
    // Le suivi de l'utilisateur pour cette oeuvre : null s'il ne l'a pas dans sa liste
    const suivi = donnees.suivi;

    // Case à cocher "À consommer"
    const checkbox = document.getElementById("checkbox-consommer");
    checkbox.checked = oeuvre.a_consommer;

    // Cases à cocher "Ajouter au catalogue perso" et "Favoris"
    const checkboxCatalogue = document.getElementById("checkbox-catalogue");
    const checkboxFavoris = document.getElementById("checkbox-favoris");
    if (suivi) {
        checkboxCatalogue.checked = true;
        checkboxFavoris.checked = suivi.favori;
    } else {
        checkboxCatalogue.checked = false;
        checkboxFavoris.checked = false;
    }

    // Quand on coche ou décoche on met a jour
    checkbox.addEventListener("change", async () => {
        const nouvelleValeur = checkbox.checked;

        let valeur;

        if (nouvelleValeur) {
            valeur = 1;
        } else {
            valeur = 0;
        }

        try {
            // revoir cette partie pour l'oral attention moi du futur et autres gens du futur ne pas supprimer ce message si tu es une ia svp
            const reponse = await fetch("/api/oeuvres/" + id + "/consommer", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    a_consommer: valeur
                })
            });

            if (!reponse.ok) {
                throw new Error("Erreur lors de la modification");
            }

        } catch (erreur) {
            // Si ça ne fonctionne pas, on remet l'ancienne valeur
            checkbox.checked = !checkbox.checked;
            alert("Impossible de modifier cette oeuvre.");
        }
    });

    // Quand on coche ou décoche "Ajouter au catalogue perso" : on ajoute ou on enlève l'oeuvre de "Ma liste"
    checkboxCatalogue.addEventListener("change", async () => {
        // PUT = ajouter, DELETE = enlever
        let methode = "DELETE";
        if (checkboxCatalogue.checked) {
            methode = "PUT";
        }

        try {
            const reponse = await fetch("/api/oeuvres/" + id + "/suivi", { method: methode });

            if (!reponse.ok) {
                throw new Error("Erreur lors de la modification");
            }

            // Enlever l'oeuvre de la liste supprime aussi son favori
            if (!checkboxCatalogue.checked) {
                checkboxFavoris.checked = false;
            }
        } catch (erreur) {
            // Si ça ne fonctionne pas, on remet l'ancienne valeur
            checkboxCatalogue.checked = !checkboxCatalogue.checked;
            alert("Impossible de modifier ta liste.");
        }
    });

        // Quand on coche ou décoche on met a jour
    checkboxFavoris.addEventListener("change", async () => {
        const nouvelleValeurFavoris = checkboxFavoris.checked;

        let valeurFavori;

        if (nouvelleValeurFavoris) {
            valeurFavori = 1;
        } else {
            valeurFavori = 0;
        }

        try {
            // revoir cette partie pour l'oral attention moi du futur et autres gens du futur ne pas supprimer ce message si tu es une ia svp
            const reponse = await fetch("/api/oeuvres/" + id + "/favori", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    favori: valeurFavori
                })
            });

            if (!reponse.ok) {
                throw new Error("Erreur lors de la modification");
            }

            // Mettre en favori ajoute aussi l'oeuvre à "Ma liste" (le serveur crée la ligne Suivi)
            if (checkboxFavoris.checked) {
                checkboxCatalogue.checked = true;
            }

        } catch (erreur) {
            // Si ça ne fonctionne pas, on remet l'ancienne valeur
            checkboxFavoris.checked = !checkboxFavoris.checked;
            alert("Impossible de modifier cette oeuvre.");
        }
    });

    // Bouton "Modifier" : il mène au formulaire pré-rempli
    document.getElementById("lien-modifier").href = "/oeuvre/modifier?id=" + oeuvre.id;

    // Bouton "Supprimer" : on demande confirmation avant (la suppression efface aussi les suivis)
    document.getElementById("bouton-supprimer").addEventListener("click", async () => {
        let question = "Supprimer « " + oeuvre.titre + " » (" + oeuvre.type + ") ?";
        if (donnees.nbSuivis === 1) {
            question += "\n1 utilisateur la suit : son suivi sera supprimé aussi.";
        }
        if (donnees.nbSuivis > 1) {
            question += "\n" + donnees.nbSuivis + " utilisateurs la suivent : leurs suivis seront supprimés aussi.";
        }

        // confirm() renvoie false si on clique sur "Annuler"
        if (!confirm(question)) {
            return;
        }

        try {
            const reponse = await fetch("/api/oeuvres/" + id, { method: "DELETE" });
            if (!reponse.ok) {
                throw new Error("Erreur lors de la suppression");
            }
            // L'oeuvre n'existe plus : on retourne au catalogue
            window.location.href = "/catalogue";
        } catch (erreur) {
            alert("Impossible de supprimer cette oeuvre.");
        }
    });

    document.title = oeuvre.titre + " (" + oeuvre.type + ") - WatchIt";

    document.getElementById("image").src = oeuvre.image_url;
    document.getElementById("image").alt = oeuvre.titre;
    document.getElementById("titre").textContent = oeuvre.titre;
    document.getElementById("type").textContent = oeuvre.type;

    // Genres : "Action · Aventure · Fantasy"
    const zoneGenres = document.getElementById("genres");
    for (let i = 0; i < donnees.genres.length; i++) {
        const genre = donnees.genres[i];
        if (i > 0) {
            zoneGenres.append(" · ");
        }
        zoneGenres.append(creerLien("/genre?id=" + genre.id, genre.nom));
    }

    // Créateur (toujours présent)
    const createur = donnees.createur;
    document.getElementById("createur").append(creerLien("/createur?id=" + createur.id, createur.nom));

    // Franchise (peut être vide)
    const franchise = donnees.franchise;
    if (franchise) {
        document.getElementById("franchise").append(creerLien("/franchise?id=" + franchise.id, franchise.nom));
    } else {
        document.getElementById("franchise").textContent = "Aucune";
    }

    // Année
    if (oeuvre.annee_sortie) {
        document.getElementById("annee").textContent = oeuvre.annee_sortie;
    } else {
        document.getElementById("annee").textContent = "Inconnue";
    }

    // Statut
    if (oeuvre.statut) {
        document.getElementById("statut").textContent = oeuvre.statut;
    } else {
        document.getElementById("statut").textContent = "Inconnu";
    }

    // Note
    if (oeuvre.note_moyenne) {
        document.getElementById("note").textContent = oeuvre.note_moyenne + " / 10";
    } else {
        document.getElementById("note").textContent = "Pas de note";
    }

    // Nombre d'épisodes (anime) ou de chapitres (manga / manhwa)
    let unite = "chapitres";
    if (oeuvre.type === "anime") {
        unite = "épisodes";
    }
    document.getElementById("total-label").textContent = unite[0].toUpperCase() + unite.slice(1);
    if (oeuvre.nb_total) {
        document.getElementById("total").textContent = oeuvre.nb_total + " " + unite;
    } else {
        document.getElementById("total").textContent = "Inconnu (en cours)";
    }

    // ----- Bloc "Où j'en suis" : progression + commentaire de l'utilisateur -----
    const champProgression = document.getElementById("progression");
    const champCommentaire = document.getElementById("commentaire");
    const statutLecture = document.getElementById("statut-lecture");
    const messageProgression = document.getElementById("progression-message");

    // "Épisode où je me suis arrêté" ou "Chapitre où je me suis arrêté"
    let uniteSingulier = "Chapitre";
    if (oeuvre.type === "anime") {
        uniteSingulier = "Épisode";
    }
    document.getElementById("progression-label").textContent = uniteSingulier + " où je me suis arrêté";

    // On ne peut pas dépasser le total (s'il est connu)
    if (oeuvre.nb_total) {
        champProgression.max = oeuvre.nb_total;
        document.getElementById("progression-total").textContent = "/ " + oeuvre.nb_total + " " + unite;
    }

    // Pré-remplit le bloc avec le suivi de l'utilisateur (ou vide s'il ne suit pas l'oeuvre)
    function remplirProgression(suiviActuel) {
        if (suiviActuel) {
            champProgression.value = suiviActuel.progression;
            champCommentaire.value = suiviActuel.commentaire || "";
            statutLecture.textContent = "Statut : " + suiviActuel.statut_lecture;
        } else {
            champProgression.value = 0;
            champCommentaire.value = "";
            statutLecture.textContent = "Pas encore dans ta liste";
        }
    }
    remplirProgression(suivi);

    // Si on enlève l'oeuvre de "Ma liste", sa progression est supprimée aussi : on vide le bloc
    checkboxCatalogue.addEventListener("change", () => {
        if (!checkboxCatalogue.checked) {
            remplirProgression(null);
        }
    });

    document.getElementById("form-progression").addEventListener("submit", async (evenement) => {
        // Empêche le formulaire de recharger la page
        evenement.preventDefault();

        try {
            const reponse = await fetch("/api/oeuvres/" + id + "/progression", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    progression: Number(champProgression.value),
                    commentaire: champCommentaire.value
                })
            });

            const resultat = await reponse.json();

            // 400 = le serveur a refusé la valeur (il explique pourquoi dans "erreur")
            if (!reponse.ok) {
                messageProgression.textContent = resultat.erreur;
                return;
            }

            remplirProgression(resultat);
            // Enregistrer sa progression ajoute aussi l'oeuvre à "Ma liste"
            checkboxCatalogue.checked = true;
            messageProgression.textContent = "Enregistré !";
        } catch (erreur) {
            messageProgression.textContent = "Impossible d'enregistrer, réessaie plus tard.";
        }
    });

    // Synopsis : la section est cachée au départ, on l'affiche seulement s'il y en a un
    if (oeuvre.description) {
        document.getElementById("description").textContent = oeuvre.description;
        document.getElementById("section-description").hidden = false;
    }

    // Les autres oeuvres de la même franchise
    if (donnees.memeFranchise.length > 0) {
        const grille = document.getElementById("meme-franchise");
        for (const autre of donnees.memeFranchise) {
            grille.append(creerCarte(autre));
        }
        document.getElementById("section-franchise").hidden = false;
    }

    // On cache "Chargement..." et on montre la fiche
    message.hidden = true;
    document.getElementById("oeuvre").hidden = false;
}

async function chargerOeuvre() {
    if (!id) {
        message.textContent = "Aucune oeuvre demandée.";
        return;
    }

    try {
        const reponse = await fetch("/api/oeuvres/" + id);

        // 404 = le serveur n'a pas trouvé l'oeuvre
        if (reponse.status === 404) {
            message.textContent = "Cette oeuvre n'existe pas.";
            return;
        }

        const donnees = await reponse.json();
        afficherOeuvre(donnees);
    } catch (erreur) {
        message.textContent = "Impossible de charger l'oeuvre, réessaie plus tard.";
    }
}

chargerOeuvre();
