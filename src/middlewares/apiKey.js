const crypto = require("crypto");
const { leerToken } = require("../utils/token");

// Protege el panel de administración. Se puede entrar de dos formas:
//   1) Sesión de un usuario admin:  Authorization: Bearer <token>   (lo usa la página web)
//   2) Header con la clave:         x-api-key: <tu clave>            (para Postman o curl)
module.exports = (req, res, next) => {
  const esperada = process.env.API_KEY;

  if (!esperada) {
    return res.status(500).json({ error: "API_KEY no configurada en el servidor" });
  }

  // 1) Sesión iniciada desde la página: admin de tienda o administrador de sistema
  const sesion = leerToken((req.header("authorization") || "").replace("Bearer ", ""));
  if (sesion && (sesion.rol === "admin" || sesion.rol === "sistema")) {
    req.usuario = sesion;
    return next();
  }
  if (sesion) {
    return res.status(403).json({ error: "Solo un administrador puede usar el panel" });
  }

  // 2) API key en el header
  const recibida = Buffer.from(req.header("x-api-key") || "");
  const correcta = Buffer.from(esperada);

  // timingSafeEqual evita ataques por tiempo de respuesta
  const valida =
    recibida.length === correcta.length &&
    crypto.timingSafeEqual(recibida, correcta);

  if (!valida) {
    return res.status(401).json({ error: "API key inválida o ausente" });
  }

  req.usuario = { id: null, rol: "sistema" }; // la API key tiene todos los permisos
  next();
};
