const crypto = require("crypto");

const DURACION = 8 * 60 * 60 * 1000; // la sesión dura 8 horas

// Firma un texto con la API_KEY del servidor. Sin esa clave nadie puede falsificar un token.
function firmar(texto) {
  return crypto.createHmac("sha256", process.env.API_KEY).update(texto).digest("base64url");
}

// El token lleva el id y el rol del usuario, y una firma al final:  datos.firma
function crearToken(usuario) {
  const datos = { id: String(usuario._id), rol: usuario.rol, vence: Date.now() + DURACION };
  const texto = Buffer.from(JSON.stringify(datos)).toString("base64url");
  return texto + "." + firmar(texto);
}

// Devuelve { id, rol } si el token es válido y no venció; si no, null
function leerToken(token) {
  if (!token || !token.includes(".")) return null;

  const [texto, firma] = token.split(".");
  const esperada = firmar(texto);
  const firmaValida =
    firma.length === esperada.length &&
    crypto.timingSafeEqual(Buffer.from(firma), Buffer.from(esperada));
  if (!firmaValida) return null;

  const datos = JSON.parse(Buffer.from(texto, "base64url").toString());
  if (datos.vence < Date.now()) return null;

  return { id: datos.id, rol: datos.rol };
}

module.exports = { crearToken, leerToken };
