// Header commun : chaque page met <script src="/js/header.js"></script> au début du <body>

const liens = [
    { url: "/", texte: "Accueil" },
    { url: "/catalogue", texte: "Catalogue" },
    { url: "/ma-liste", texte: "Ma liste" },
    { url: "/profil", texte: "Profil" },
];

const nav = liens
    .map((lien) => {
        // Met en gras le lien de la page actuelle
        const actif = lien.url === window.location.pathname ? ' class="actif"' : "";
        return `<a href="${lien.url}"${actif}>${lien.texte}</a>`;
    })
    .join("");

document.body.insertAdjacentHTML(
    "afterbegin",
    `<header class="entete">
        <a href="/" class="logo">WatchIt</a>
        <nav>${nav}</nav>
    </header>`
);
