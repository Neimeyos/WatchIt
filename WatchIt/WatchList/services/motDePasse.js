const crypto = require("crypto");

// Renvoie "sel:hash". Le sel aléatoire fait que deux mots de passe identiques ont pas le même hash
function hacherMotDePasse(motDePasse) {
    const sel = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(motDePasse, sel, 64).toString("hex");
    return `${sel}:${hash}`;
}

// Pour la connexion : rehache avec le même sel et compare (true si c'est le bon)
function verifierMotDePasse(motDePasse, stocke) {
    const [sel, hash] = stocke.split(":");
    const essai = crypto.scryptSync(motDePasse, sel, 64);
    return crypto.timingSafeEqual(essai, Buffer.from(hash, "hex"));
}

module.exports = { hacherMotDePasse, verifierMotDePasse };
