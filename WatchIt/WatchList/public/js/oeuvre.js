// Page /oeuvre?id=3 : on lit l'id dans l'adresse et on remplit la page avec /api/oeuvres/:id
// textContent partout (pas innerHTML) pour qu'un texte de la base puisse pas injecter de HTML

const id = new URLSearchParams(window.location.search).get("id");
const message = document.getElementById("message");

// Statut, note et total
function afficherInfos(oeuvre) {
    document.getElementById("statut").textContent = oeuvre.statut ?? "Inconnu";
    document.getElementById("note").textContent = oeuvre.note_moyenne ? `${oeuvre.note_moyenne} / 10` : "Pas de note";

    const unite = oeuvre.type === "anime" ? "épisodes" : "chapitres";
    document.getElementById("total-label").textContent = oeuvre.type === "anime" ? "Épisodes" : "Chapitres";
    document.getElementById("total").textContent = oeuvre.nb_total ? `${oeuvre.nb_total} ${unite}` : "Inconnu (en cours)";
}

function lien(url, texte) {
    const a = document.createElement("a");
    a.href = url;
    a.textContent = texte;
    return a;
}

function carte(oeuvre) {
    const a = document.createElement("a");
    a.className = "carte";
    a.href = `/oeuvre?id=${oeuvre.id}`;

    const img = document.createElement("img");
    img.src = oeuvre.image_url;
    img.alt = oeuvre.titre;

    const titre = document.createElement("h3");
    titre.textContent = oeuvre.titre;

    const infos = document.createElement("p");
    infos.textContent = oeuvre.type;

    a.append(img, titre, infos);
    return a;
}

async function chargerOeuvre() {
    if (!id) {
        message.textContent = "Aucune oeuvre demandée.";
        return;
    }

    let donnees;
    try {
        const rep = await fetch(`/api/oeuvres/${id}`);
        if (rep.status === 404) {
            message.textContent = "Cette oeuvre n'existe pas.";
            return;
        }
        if (!rep.ok) throw new Error(rep.status);
        donnees = await rep.json();
    } catch (erreur) {
        message.textContent = "Impossible de charger l'oeuvre, réessaie plus tard.";
        return;
    }

    const { oeuvre, createur, franchise, genres, memeFranchise } = donnees;

    document.title = `${oeuvre.titre} (${oeuvre.type}) - WatchIt`;
    document.getElementById("titre").textContent = oeuvre.titre;
    document.getElementById("type").textContent = oeuvre.type;
    document.getElementById("annee").textContent = oeuvre.annee_sortie ?? "Inconnue";
    document.getElementById("genres").textContent = genres.map((g) => g.nom).join(" · ");

    const image = document.getElementById("image");
    image.src = oeuvre.image_url;
    image.alt = oeuvre.titre;

    document.getElementById("createur").append(lien(`/createur?id=${createur.id}`, createur.nom));

    const zoneFranchise = document.getElementById("franchise");
    if (franchise) {
        zoneFranchise.append(lien(`/franchise?id=${franchise.id}`, franchise.nom));
    } else {
        zoneFranchise.textContent = "Aucune";
    }

    afficherInfos(oeuvre);

    if (oeuvre.description) {
        document.getElementById("description").textContent = oeuvre.description;
        document.getElementById("section-description").hidden = false;
    }

    if (memeFranchise.length > 0) {
        const grille = document.getElementById("meme-franchise");
        for (const autre of memeFranchise) grille.append(carte(autre));
        document.getElementById("section-franchise").hidden = false;
    }

    message.hidden = true;
    document.getElementById("oeuvre").hidden = false;
}

chargerOeuvre();
