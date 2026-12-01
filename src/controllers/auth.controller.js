const bcrypt = require("bcryptjs");
const Usuario = require("../models/usuario.model");
const { firmar } = require("../utils/token");

const publico = (u) => ({ _id: u._id, nombre: u.nombre, email: u.email, telefono: u.telefono, rol: u.rol });

module.exports = {
  // POST /api/auth/login  { email, password }
  login: async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Escribe tu correo y tu contraseña" });
    }

    const usuario = await Usuario.findOne({ email: String(email).toLowerCase().trim() }).select("+password_hash");
    const correcta = usuario && usuario.password_hash && (await bcrypt.compare(String(password), usuario.password_hash));
    if (!correcta) return res.status(401).json({ error: "Correo o contraseña incorrectos" });
    if (usuario.activo === false) return res.status(403).json({ error: "Tu cuenta está desactivada" });

    const token = firmar({ id: String(usuario._id), rol: usuario.rol, nombre: usuario.nombre });
    res.json({ token, usuario: publico(usuario) });
  },

  // GET /api/auth/yo  -> datos del usuario de la sesión
  yo: async (req, res) => {
    const usuario = await Usuario.findById(req.usuario.id);
    if (!usuario) return res.status(404).json({ error: "Usuario no encontrado" });
    res.json(publico(usuario));
  },
};
