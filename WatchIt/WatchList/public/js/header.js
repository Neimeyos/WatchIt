// Header commun à toutes les pages.
// Chaque page met <script src="/js/header.js"></script> au début du <body>.

const liens = [
    { url: "/", texte: "Accueil" },
    { url: "/catalogue", texte: "Catalogue" },
    { url: "/createurs", texte: "Créateurs" },
    { url: "/ma-liste", texte: "Ma liste" },
];

// On fabrique le HTML des liens un par un
let nav = "";
for (const lien of liens) {
    // Le lien de la page où on est a la classe "actif" (il est en gras)
    if (lien.url === window.location.pathname) {
        nav += `<a href="${lien.url}" class="actif">${lien.texte}</a>`;
    } else {
        nav += `<a href="${lien.url}">${lien.texte}</a>`;
    }
}

const header = `
    <header class="entete">
        <a href="/" class="logo">WatchIt</a>
        <nav>${nav}</nav>
    </header>
`;

// On ajoute le header tout en haut du <body>
document.body.insertAdjacentHTML("afterbegin", header);
