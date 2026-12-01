// 1) Variables de entorno SIEMPRE primero
require("dotenv").config({ path: ".env.development" });

const path = require("path");
const express = require("express");
require("./config/mensajes");
const conectarDB = require("./config/db");
const apiKey = require("./middlewares/apiKey");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");
const routes = require("./routes");

const app = express();

app.use(express.json());

// Capa de presentación (HTML, CSS y JS de la carpeta public)
app.use(express.static(path.join(__dirname, "..", "public")));

// Pública (sin API key)
app.get("/health", (req, res) => res.json({ ok: true }));

// Login y registro (públicas)
app.use("/api/auth", require("./routes/auth.routes"));

// Tienda para clientes (cada ruta decide si exige sesión)
app.use("/api/tienda", require("./routes/tienda.routes"));

// Panel de administración: sesión de admin o API key
app.use("/api", apiKey, routes);

// Siempre al final
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Solo se abre el puerto cuando la BD ya conectó
conectarDB().then(() => {
  app.listen(PORT, () => console.log(`Servidor escuchando en el puerto ${PORT}`));
});
