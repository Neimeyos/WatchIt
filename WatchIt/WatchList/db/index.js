require("dotenv").config();
const { drizzle } = require("drizzle-orm/libsql");

// DATABASE_URL est dans le .env
const db = drizzle(process.env.DATABASE_URL);

module.exports = db;
