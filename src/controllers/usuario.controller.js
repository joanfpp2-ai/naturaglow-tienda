const bcrypt = require("bcryptjs");
const Usuario = require("../models/usuario.model");
const Perfil = require("../models/perfil.model");
const MetodoPago = require("../models/metodoPago.model");
const Pedido = require("../models/pedido.model");
const Publicacion = require("../models/publicacion.model");
const Comentario = require("../models/comentario.model");
const Notificacion = require("../models/notificacion.model");
const crud = require("./crud.factory");

// No se puede eliminar un usuario que tiene datos relacionados
const base = crud(Usuario, "Usuario", {
  orden: "nombre",
  dependencias: [
    [Perfil, "usuario_id", "perfil"],
    [MetodoPago, "usuario_id", "métodos de pago"],
    [Pedido, "usuario_id", "pedidos"],
    [Publicacion, "usuario_id", "publicaciones"],
    [Comentario, "usuario_id", "comentarios"],
    [Notificacion, "usuario_id", "notificaciones"],
  ],
});

// Recibe "password" en texto plano y guarda solo su hash en "password_hash".
// Nunca se acepta password_hash directamente desde el cliente.
const prepararPassword = async (body) => {
  const { password, password_hash, ...datos } = body || {};
  if (password !== undefined) {
    if (typeof password !== "string" || password.length < 6) {
      const err = new Error("La contraseña debe tener al menos 6 caracteres");
      err.status = 400;
      throw err;
    }
    datos.password_hash = await bcrypt.hash(password, 10);
  }
  return datos;
};

module.exports = {
  ...base,

  // Registro desde la tienda: siempre se crea como cliente.
  // Solo el administrador de sistema puede crear admins u otros usuarios de sistema.
  crear: async (req, res) => {
    const esSistema = req.usuario && req.usuario.rol === "sistema";
    const body = { ...(req.body || {}) };
    if (!esSistema) {
      body.rol = "cliente";
      body.activo = true;
      if (!body.password) return res.status(400).json({ error: "La contraseña es obligatoria" });
    }
    req.body = await prepararPassword(body);
    return base.crear(req, res);
  },

  actualizar: async (req, res) => {
    req.body = await prepararPassword(req.body);
    return base.actualizar(req, res);
  },
};
