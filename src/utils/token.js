const crypto = require("crypto");

// Token firmado con HMAC-SHA256: "datos.firma" (sin librerías externas)
// datos = JSON en base64url con { id, rol, nombre, exp }

const secreto = () => process.env.TOKEN_SECRET || process.env.API_KEY || "naturaglow";
const HORAS = 8;

const firmar = (datos) => {
  const cuerpo = Buffer.from(JSON.stringify({ ...datos, exp: Date.now() + HORAS * 3600 * 1000 })).toString("base64url");
  const firma = crypto.createHmac("sha256", secreto()).update(cuerpo).digest("base64url");
  return `${cuerpo}.${firma}`;
};

// Devuelve los datos si el token es válido y no venció; si no, null
const verificar = (token) => {
  const [cuerpo, firma] = String(token || "").split(".");
  if (!cuerpo || !firma) return null;

  const esperada = crypto.createHmac("sha256", secreto()).update(cuerpo).digest("base64url");
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const datos = JSON.parse(Buffer.from(cuerpo, "base64url").toString());
    return datos.exp > Date.now() ? datos : null;
  } catch {
    return null;
  }
};

module.exports = { firmar, verificar };
