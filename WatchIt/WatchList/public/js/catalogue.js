// Les filtres sont recopiés dans l'adresse (/catalogue?type=anime...) pour pas les perdre au rechargement

const form = document.getElementById("filtres");
const compteur = document.getElementById("compteur");
const resultats = document.getElementById("resultats");
let genresCharges = false;

function carte(oeuvre) {
    const a = document.createElement("a");
    a.className = "carte";
    a.href = `/oeuvre?id=${oeuvre.id}`;

    const img = document.createElement("img");
    img.src = oeuvre.image_url;
    img.alt = oeuvre.titre;

    const titre = document.createElement("h3");
    titre.textContent = oeuvre.titre;

    // "anime · 2013 · ★ 8.58", filter(Boolean) enlève les infos vides
    const infos = document.createElement("p");
    const details = [oeuvre.type, oeuvre.annee_sortie, oeuvre.note_moyenne ? `★ ${oeuvre.note_moyenne}` : null];
    infos.textContent = details.filter(Boolean).join(" · ");

    a.append(img, titre, infos);
    return a;
}

// Remplit le menu des genres une seule fois, avec les genres envoyés par le serveur
function remplirGenres(genres) {
    const select = form.elements.genre;
    const choisi = new URLSearchParams(window.location.search).get("genre");
    for (const genre of genres) {
        const option = document.createElement("option");
        option.value = genre.id;
        option.textContent = genre.nom;
        select.append(option);
    }
    if (choisi) select.value = choisi;
    genresCharges = true;
}

async function chargerCatalogue() {
    // Champs remplis du formulaire -> "q=naruto&type=anime..."
    const params = new URLSearchParams();
    for (const [nom, valeur] of new FormData(form)) {
        if (valeur.trim()) params.set(nom, valeur.trim());
    }
    if (params.get("tri") === "titre") params.delete("tri");

    // Au 1er chargement le menu des genres est encore vide, donc on prend le genre dans l'adresse
    if (!genresCharges) {
        const genre = new URLSearchParams(window.location.search).get("genre");
        if (genre) params.set("genre", genre);
    }

    // Change l'adresse sans recharger la page
    const recherche = params.toString();
    history.replaceState(null, "", recherche ? `/catalogue?${recherche}` : "/catalogue");

    try {
        const rep = await fetch(`/api/catalogue?${recherche}`);
        if (!rep.ok) throw new Error(rep.status);
        const { oeuvres, genres } = await rep.json();

        if (!genresCharges) remplirGenres(genres);

        resultats.innerHTML = "";
        compteur.textContent = oeuvres.length === 0
            ? "Aucune oeuvre ne correspond à ta recherche."
            : `${oeuvres.length} oeuvre${oeuvres.length > 1 ? "s" : ""}`;
        for (const oeuvre of oeuvres) resultats.append(carte(oeuvre));
    } catch (erreur) {
        compteur.textContent = "Impossible de charger le catalogue, réessaie plus tard.";
    }
}

// Remet les filtres de l'adresse dans le formulaire (sauf genre, géré par remplirGenres)
for (const [nom, valeur] of new URLSearchParams(window.location.search)) {
    if (form.elements[nom] && nom !== "genre") form.elements[nom].value = valeur;
}

form.addEventListener("change", chargerCatalogue);

// On attend 300 ms après la dernière lettre tapée, pour pas faire une requête par lettre
let minuteur;
form.elements.q.addEventListener("input", () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(chargerCatalogue, 300);
});

// Empêche Entrée de recharger la page
form.addEventListener("submit", (e) => {
    e.preventDefault();
    chargerCatalogue();
});

chargerCatalogue();
