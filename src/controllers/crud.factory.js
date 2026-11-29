const mongoose = require("mongoose");

const RESERVADOS = new Set(["page", "limit", "sort", "populate"]);

// Convierte ?campo=valor en un filtro, solo para campos que existen en el schema.
// Ej: GET /api/pedidos?usuario_id=...&estado=pagado
const construirFiltro = (Model, query) => {
  const filtro = {};
  for (const [campo, valor] of Object.entries(query)) {
    if (RESERVADOS.has(campo) || !Model.schema.path(campo)) continue;
    filtro[campo] = valor;
  }
  return filtro;
};

// ?populate=true rellena las referencias configuradas (ej. usuario_id -> datos del usuario)
const aplicarPopulate = (consulta, req, populate) =>
  populate && req.query.populate === "true" ? consulta.populate(populate) : consulta;

const validarId = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "ID inválido" });
    return false;
  }
  return true;
};

/**
 * Devuelve las 5 operaciones CRUD para cualquier modelo de Mongoose.
 * @param {mongoose.Model} Model
 * @param {string} nombre        Nombre para los mensajes ("Producto")
 * @param {object} [opciones]
 * @param {string|object[]} [opciones.populate]  Referencias a rellenar con ?populate=true
 * @param {string} [opciones.orden]              Orden por defecto (ej. "-fecha")
 * @param {Array} [opciones.dependencias]        Registros que impiden eliminar: [Modelo, campo, "descripción"]
 */
module.exports = (Model, nombre = "Registro", { populate, orden = "_id", dependencias = [] } = {}) => ({
  listar: async (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);
    const sort = typeof req.query.sort === "string" ? req.query.sort : orden;
    const filtro = construirFiltro(Model, req.query);

    const [data, total] = await Promise.all([
      aplicarPopulate(Model.find(filtro).sort(sort).skip((page - 1) * limit).limit(limit), req, populate),
      Model.countDocuments(filtro),
    ]);

    res.json({ page, limit, total, data });
  },

  obtener: async (req, res) => {
    if (!validarId(req, res)) return;
    const doc = await aplicarPopulate(Model.findById(req.params.id), req, populate);
    if (!doc) return res.status(404).json({ error: `${nombre} no encontrado` });
    res.json(doc);
  },

  crear: async (req, res) => {
    const doc = await Model.create(req.body);
    res.status(201).json(doc);
  },

  actualizar: async (req, res) => {
    if (!validarId(req, res)) return;

    // Un campo enviado vacío ("") se elimina del documento
    const cambios = {};
    for (const [campo, valor] of Object.entries(req.body || {})) {
      if (valor === "") {
        cambios.$unset = { ...cambios.$unset, [campo]: "" };
      } else {
        cambios.$set = { ...cambios.$set, [campo]: valor };
      }
    }

    const doc = await Model.findByIdAndUpdate(req.params.id, cambios, {
      returnDocument: "after", // devuelve el documento ya actualizado
      runValidators: true,     // aplica las reglas del schema
    });
    if (!doc) return res.status(404).json({ error: `${nombre} no encontrado` });
    res.json(doc);
  },

  eliminar: async (req, res) => {
    if (!validarId(req, res)) return;

    // Antes de eliminar, se revisa si otros registros lo están usando
    const enUso = [];
    for (const [OtroModelo, campo, descripcion] of dependencias) {
      const cantidad = await OtroModelo.countDocuments({ [campo]: req.params.id });
      if (cantidad > 0) {
        enUso.push(`${descripcion} (${cantidad})`);
      }
    }

    if (enUso.length > 0) {
      let mensaje = "No se puede eliminar porque está siendo usado en: " + enUso.join(", ") + ".";
      if (Model.schema.path("activo")) {
        mensaje += " Puedes desactivarlo en su lugar.";
      }
      return res.status(409).json({ error: mensaje });
    }

    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: `${nombre} no encontrado` });
    res.json({ mensaje: `${nombre} eliminado`, id: doc._id });
  },
});

module.exports.validarId = validarId;
