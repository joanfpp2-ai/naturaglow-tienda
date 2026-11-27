const crypto = require("crypto");

// Exige el header:  x-api-key: <tu clave>
module.exports = (req, res, next) => {
  const esperada = process.env.API_KEY;

  if (!esperada) {
    return res.status(500).json({ error: "API_KEY no configurada en el servidor" });
  }

  const recibida = Buffer.from(req.header("x-api-key") || "");
  const correcta = Buffer.from(esperada);

  // timingSafeEqual evita ataques por tiempo de respuesta
  const valida =
    recibida.length === correcta.length &&
    crypto.timingSafeEqual(recibida, correcta);

  if (!valida) {
    return res.status(401).json({ error: "API key inválida o ausente" });
  }

  next();
};
