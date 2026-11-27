// 1) Variables de entorno SIEMPRE primero
require("dotenv").config({ path: ".env.development" });

const express = require("express");
const conectarDB = require("./config/db");
const apiKey = require("./middlewares/apiKey");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");
const routes = require("./routes");

const app = express();

app.use(express.json());

// Pública (sin API key)
app.get("/health", (req, res) => res.json({ ok: true }));

// Protegidas con API key
app.use("/api", apiKey, routes);

// Siempre al final
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Solo se abre el puerto cuando la BD ya conectó
conectarDB().then(() => {
  app.listen(PORT, () => console.log(`Servidor escuchando en el puerto ${PORT}`));
});
