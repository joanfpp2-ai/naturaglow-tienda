const { leerToken } = require("../utils/token");

// Lee el header "Authorization: Bearer <token>".
// Si es válido deja el usuario en req.usuario = { id, rol }; si no, req.usuario = null
const leerSesion = (req, res, next) => {
  const token = (req.header("authorization") || "").replace("Bearer ", "");
  req.usuario = leerToken(token);
  next();
};

// Para las rutas que exigen haber iniciado sesión
const requiereSesion = (req, res, next) => {
  if (!req.usuario) {
    return res.status(401).json({ error: "Debes iniciar sesión" });
  }
  next();
};

module.exports = { leerSesion, requiereSesion };
