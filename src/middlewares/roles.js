// El admin de tienda puede consultar todo, pero solo el administrador de sistema
// puede crear, editar o borrar en estas colecciones (usuarios, perfiles, pagos, etc.)
const soloSistemaModifica = (req, res, next) => {
  if (req.method !== "GET" && req.usuario.rol !== "sistema") {
    return res.status(403).json({ error: "Solo el administrador de sistema puede modificar estos datos" });
  }
  next();
};

module.exports = { soloSistemaModifica };
