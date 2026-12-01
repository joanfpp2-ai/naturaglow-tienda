const bcrypt = require("bcryptjs");
const Usuario = require("../models/usuario.model");
const Perfil = require("../models/perfil.model");
const { crearToken } = require("../utils/token");

function error(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

// Lo que recibe la página al entrar: el token y los datos básicos del usuario
function respuestaSesion(usuario) {
  return {
    token: crearToken(usuario),
    usuario: { _id: usuario._id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol },
  };
}

// "ana.torres@mail.com" -> "@ana.torres" (si ya existe: "@ana.torres2", "@ana.torres3"...)
async function nombreDeUsuarioLibre(email) {
  let base = "@" + email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 20);
  if (base.length < 3) base = "@cliente";

  let nombre = base;
  let numero = 1;
  while (await Perfil.exists({ usuario: nombre })) {
    numero = numero + 1;
    nombre = base + numero;
  }
  return nombre;
}

// POST /api/auth/registro
async function registro(req, res) {
  const { nombre, email, telefono, password, rol, clave_admin } = req.body || {};

  if (typeof password !== "string" || password.length < 6) {
    throw error(400, "La contraseña debe tener al menos 6 caracteres");
  }

  // Para crear un administrador hay que conocer la API_KEY del servidor
  if (rol === "admin" && clave_admin !== process.env.API_KEY) {
    throw error(403, "La clave de administrador no es correcta");
  }

  const usuario = await Usuario.create({
    nombre: nombre,
    email: email,
    telefono: telefono || undefined,
    rol: rol === "admin" ? "admin" : "cliente",
    password_hash: await bcrypt.hash(password, 10),
    activo: true,
    fecha_registro: new Date(),
  });

  // Los clientes reciben su perfil de la red social al registrarse
  if (usuario.rol === "cliente") {
    await Perfil.create({ usuario_id: usuario._id, usuario: await nombreDeUsuarioLibre(usuario.email) });
  }

  res.status(201).json(respuestaSesion(usuario));
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body || {};

  const usuario = await Usuario.findOne({ email: String(email || "").trim().toLowerCase() })
    .select("+password_hash");

  const claveCorrecta =
    usuario && usuario.password_hash && (await bcrypt.compare(String(password || ""), usuario.password_hash));

  if (!claveCorrecta) {
    throw error(401, "Correo o contraseña incorrectos");
  }
  if (usuario.activo === false) {
    throw error(403, "Tu cuenta está desactivada");
  }

  res.json(respuestaSesion(usuario));
}

module.exports = { registro, login };
