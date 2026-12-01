const crypto = require("crypto");
const mongoose = require("mongoose");
const { verificar } = require("../utils/token");
const REGLAS = require("../config/permisos");

const OPERACION = { GET: "leer", POST: "crear", PUT: "editar", PATCH: "editar", DELETE: "borrar" };

const claveValida = (recibida) => {
  const esperada = process.env.API_KEY;
  if (!esperada || !recibida) return false;
  const a = Buffer.from(recibida);
  const b = Buffer.from(esperada);
  return a.length === b.length && crypto.timingSafeEqual(a, b); // evita ataques por tiempo
};

// Identifica a quien hace la petición:
//   - x-api-key (Postman, integraciones): se trata como rol sistema
//   - Authorization: Bearer <token> (tienda y panel): el usuario que inició sesión
//   - nada: visitante (solo puede usar lo público)
const identificar = (req, res, next) => {
  req.usuario = null;

  if (claveValida(req.header("x-api-key"))) {
    req.usuario = { id: null, rol: "sistema", nombre: "API key" };
    return next();
  }

  const auth = req.header("authorization") || "";
  if (auth.startsWith("Bearer ")) {
    const datos = verificar(auth.slice(7));
    if (!datos) return res.status(401).json({ error: "La sesión venció, vuelve a iniciar sesión" });
    req.usuario = { id: datos.id, rol: datos.rol, nombre: datos.nombre };
  }
  next();
};

// Express 5 recalcula req.query en cada lectura, por eso se reemplaza la propiedad
const fijarQuery = (req, cambios) => {
  const query = { ...req.query, ...cambios };
  Object.defineProperty(req, "query", { value: query, writable: true, configurable: true });
};

// Aplica las reglas de config/permisos.js a un recurso
const permisos = (recurso, Model) => async (req, res, next) => {
  const regla = REGLAS[recurso];
  const operacion = OPERACION[req.method];
  const permitidos = regla[operacion];

  if (permitidos === "publico") return next();
  if (!req.usuario) return res.status(401).json({ error: "Necesitas iniciar sesión" });
  if (!permitidos.includes(req.usuario.rol)) {
    return res.status(403).json({ error: "Tu usuario no tiene permiso para esta acción" });
  }

  // Un cliente solo puede ver y modificar lo suyo
  if (req.usuario.rol === "cliente" && regla.propio && regla.propioEn.includes(operacion)) {
    const campo = regla.propio;
    const id = req.path.split("/")[1];

    if (operacion === "crear") {
      req.body = { ...(req.body || {}), [campo]: req.usuario.id };
    } else if (!id) {
      fijarQuery(req, { [campo]: req.usuario.id });
    } else {
      if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: "ID inválido" });
      const doc = await Model.findById(id).select(campo).lean();
      if (!doc || String(doc[campo]) !== String(req.usuario.id)) {
        return res.status(404).json({ error: "Registro no encontrado" });
      }
      if (req.body && campo in req.body) delete req.body[campo]; // no se puede cambiar el dueño
    }
  }
  next();
};

// Para rutas que solo exigen haber iniciado sesión
const conSesion = (req, res, next) =>
  req.usuario && req.usuario.id ? next() : res.status(401).json({ error: "Necesitas iniciar sesión" });

module.exports = { identificar, permisos, conSesion };
