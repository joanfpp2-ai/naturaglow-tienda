const bcrypt = require("bcryptjs");
const Usuario = require("../models/usuario.model");
const crud = require("./crud.factory");

const base = crud(Usuario, "Usuario", { orden: "nombre" });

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

  crear: async (req, res) => {
    req.body = await prepararPassword(req.body);
    return base.crear(req, res);
  },

  actualizar: async (req, res) => {
    req.body = await prepararPassword(req.body);
    return base.actualizar(req, res);
  },
};
