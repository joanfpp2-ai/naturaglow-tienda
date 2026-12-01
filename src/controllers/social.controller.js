const Usuario = require("../models/usuario.model");
const Perfil = require("../models/perfil.model");
const Producto = require("../models/producto.model");
const Publicacion = require("../models/publicacion.model");
const Comentario = require("../models/comentario.model");
const MeGusta = require("../models/meGusta.model");
const Seguidor = require("../models/seguidor.model");
const Pedido = require("../models/pedido.model");
const { stockPorProducto } = require("./tienda.controller");

function error(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

// Nombre, @usuario y foto de varias personas: { idUsuario: { _id, nombre, usuario, foto } }
async function datosDePersonas(ids) {
  const usuarios = await Usuario.find({ _id: { $in: ids } });
  const perfiles = await Perfil.find({ usuario_id: { $in: ids } });

  const personas = {};
  for (const u of usuarios) {
    personas[String(u._id)] = { _id: u._id, nombre: u.nombre, usuario: "", foto: "" };
  }
  for (const p of perfiles) {
    const persona = personas[String(p.usuario_id)];
    if (persona) {
      persona.usuario = p.usuario;
      persona.foto = p.foto || "";
    }
  }
  return personas;
}

// GET /api/tienda/productos/:id
// El producto, su stock y sus reseñas (publicaciones) con comentarios y me gusta
async function verProducto(req, res) {
  const producto = await Producto.findById(req.params.id).lean();
  if (!producto) throw error(404, "Producto no encontrado");

  const stock = await stockPorProducto();
  producto.stock = stock[String(producto._id)] || 0;

  const publicaciones = await Publicacion.find({ producto_id: producto._id }).sort("-fecha").lean();
  const idsPublicaciones = publicaciones.map((p) => p._id);
  const comentarios = await Comentario.find({ publicacion_id: { $in: idsPublicaciones } }).sort("fecha").lean();
  const meGustas = await MeGusta.find({ publicacion_id: { $in: idsPublicaciones } });

  const idsPersonas = publicaciones.map((p) => p.usuario_id).concat(comentarios.map((c) => c.usuario_id));
  const personas = await datosDePersonas(idsPersonas);
  const miId = req.usuario ? req.usuario.id : null;

  // Cuenta los me gusta de una publicación (comentarioId = null) o de un comentario
  function contar(publicacionId, comentarioId) {
    let total = 0;
    let mio = false;
    for (const m of meGustas) {
      const mismaPublicacion = String(m.publicacion_id) === String(publicacionId);
      const mismoComentario = String(m.comentario_id || "") === String(comentarioId || "");
      if (mismaPublicacion && mismoComentario) {
        total = total + 1;
        if (String(m.usuario_id) === miId) mio = true;
      }
    }
    return { total, mio };
  }

  producto.resenas = publicaciones.map((pub) => {
    const meGusta = contar(pub._id, null);
    return {
      _id: pub._id,
      texto: pub.texto,
      fecha: pub.fecha,
      autor: personas[String(pub.usuario_id)],
      me_gusta: meGusta.total,
      yo_di_me_gusta: meGusta.mio,
      comentarios: comentarios
        .filter((c) => String(c.publicacion_id) === String(pub._id))
        .map((c) => {
          const meGustaComentario = contar(pub._id, c._id);
          return {
            _id: c._id,
            texto: c.texto,
            fecha: c.fecha,
            autor: personas[String(c.usuario_id)],
            me_gusta: meGustaComentario.total,
            yo_di_me_gusta: meGustaComentario.mio,
          };
        }),
    };
  });

  res.json(producto);
}

// POST /api/tienda/publicaciones   { producto_id, texto }
async function crearPublicacion(req, res) {
  const publicacion = await Publicacion.create({
    usuario_id: req.usuario.id,
    producto_id: req.body.producto_id,
    texto: req.body.texto,
  });
  res.status(201).json(publicacion);
}

// POST /api/tienda/comentarios   { publicacion_id, texto }
async function crearComentario(req, res) {
  const publicacion = await Publicacion.findById(req.body.publicacion_id);
  if (!publicacion) throw error(404, "La publicación no existe");

  const comentario = await Comentario.create({
    publicacion_id: publicacion._id,
    usuario_id: req.usuario.id,
    texto: req.body.texto,
  });
  res.status(201).json(comentario);
}

// POST /api/tienda/me-gusta   { publicacion_id }  o  { comentario_id }
// Si ya le diste me gusta, lo quita (como un interruptor)
async function darMeGusta(req, res) {
  const filtro = { usuario_id: req.usuario.id };

  if (req.body.comentario_id) {
    const comentario = await Comentario.findById(req.body.comentario_id);
    if (!comentario) throw error(404, "El comentario no existe");
    filtro.publicacion_id = comentario.publicacion_id;
    filtro.comentario_id = comentario._id;
  } else {
    const publicacion = await Publicacion.findById(req.body.publicacion_id);
    if (!publicacion) throw error(404, "La publicación no existe");
    filtro.publicacion_id = publicacion._id;
    filtro.comentario_id = { $exists: false };
  }

  const existente = await MeGusta.findOne(filtro);
  if (existente) {
    await MeGusta.deleteOne({ _id: existente._id });
  } else {
    await MeGusta.create({
      publicacion_id: filtro.publicacion_id,
      comentario_id: req.body.comentario_id ? filtro.comentario_id : undefined,
      usuario_id: req.usuario.id,
    });
  }

  const total = await MeGusta.countDocuments({
    publicacion_id: filtro.publicacion_id,
    comentario_id: filtro.comentario_id,
  });

  // El contador de la publicación se mantiene igual al número real de me gusta
  if (!req.body.comentario_id) {
    await Publicacion.updateOne({ _id: filtro.publicacion_id }, { $set: { me_gusta: total } });
  }

  res.json({ me_gusta: !existente, total: total });
}

// Deja los contadores del perfil iguales a los datos reales de la colección seguidores
async function actualizarContadores(usuarioId) {
  const seguidores = await Seguidor.countDocuments({ seguido_id: usuarioId });
  const siguiendo = await Seguidor.countDocuments({ seguidor_id: usuarioId });
  await Perfil.updateOne({ usuario_id: usuarioId }, { $set: { seguidores, siguiendo } });
}

// POST /api/tienda/seguir/:id   (si ya lo sigues, deja de seguirlo)
async function seguir(req, res) {
  const otro = req.params.id;
  if (otro === req.usuario.id) throw error(400, "No puedes seguirte a ti mismo");
  if (!(await Usuario.exists({ _id: otro }))) throw error(404, "Usuario no encontrado");

  const filtro = { seguidor_id: req.usuario.id, seguido_id: otro };
  const existente = await Seguidor.findOne(filtro);
  if (existente) {
    await Seguidor.deleteOne({ _id: existente._id });
  } else {
    await Seguidor.create(filtro);
  }

  await actualizarContadores(otro);
  await actualizarContadores(req.usuario.id);

  res.json({ siguiendo: !existente, seguidores: await Seguidor.countDocuments({ seguido_id: otro }) });
}

// GET /api/tienda/perfiles/:id   (id = el _id del usuario, o "yo")
async function verPerfil(req, res) {
  const id = req.params.id === "yo" && req.usuario ? req.usuario.id : req.params.id;

  const usuario = await Usuario.findById(id);
  if (!usuario) throw error(404, "Usuario no encontrado");

  const perfil = await Perfil.findOne({ usuario_id: usuario._id });
  const listaSeguidores = await Seguidor.find({ seguido_id: usuario._id }).sort("-fecha");
  const listaSiguiendo = await Seguidor.find({ seguidor_id: usuario._id }).sort("-fecha");
  const publicaciones = await Publicacion.find({ usuario_id: usuario._id }).sort("-fecha").populate("producto_id", "nombre imagen");

  const personas = await datosDePersonas(
    listaSeguidores.map((s) => s.seguidor_id).concat(listaSiguiendo.map((s) => s.seguido_id))
  );

  const esMio = req.usuario !== null && req.usuario.id === String(usuario._id);
  const miId = req.usuario ? req.usuario.id : "";

  const respuesta = {
    usuario: { _id: usuario._id, nombre: usuario.nombre, telefono: esMio ? usuario.telefono : undefined, rol: usuario.rol },
    perfil: perfil,
    seguidores: listaSeguidores.map((s) => personas[String(s.seguidor_id)]).filter(Boolean),
    siguiendo: listaSiguiendo.map((s) => personas[String(s.seguido_id)]).filter(Boolean),
    publicaciones: publicaciones,
    es_mio: esMio,
    lo_sigo: listaSeguidores.some((s) => String(s.seguidor_id) === miId),
  };

  // Los pedidos solo los ve el dueño de la cuenta
  if (esMio) {
    respuesta.pedidos = await Pedido.find({ usuario_id: usuario._id }).sort("-fecha").populate("items.producto_id", "nombre");
  }

  res.json(respuesta);
}

// PUT /api/tienda/mi-perfil   { nombre, telefono, usuario, bio, tipo_piel, foto }
async function guardarMiPerfil(req, res) {
  const datos = req.body || {};
  if (!datos.usuario) throw error(400, "Escribe tu nombre de usuario");

  // Datos de la cuenta (colección usuarios)
  const cambiosUsuario = { $set: { nombre: datos.nombre } };
  if (datos.telefono) {
    cambiosUsuario.$set.telefono = datos.telefono;
  } else {
    cambiosUsuario.$unset = { telefono: "" };
  }
  await Usuario.updateOne({ _id: req.usuario.id }, cambiosUsuario, { runValidators: true });

  // Datos del perfil (colección perfiles). Un campo vacío se borra.
  const cambiosPerfil = { $set: { usuario: datos.usuario, bio: datos.bio || "" }, $unset: {} };
  for (const campo of ["tipo_piel", "foto"]) {
    if (datos[campo]) {
      cambiosPerfil.$set[campo] = datos[campo];
    } else {
      cambiosPerfil.$unset[campo] = "";
    }
  }
  if (Object.keys(cambiosPerfil.$unset).length === 0) delete cambiosPerfil.$unset;

  const perfil = await Perfil.findOneAndUpdate({ usuario_id: req.usuario.id }, cambiosPerfil, {
    upsert: true, // si todavía no tiene perfil, se crea
    returnDocument: "after",
    runValidators: true,
  });

  await actualizarContadores(req.usuario.id);
  res.json(perfil);
}

module.exports = {
  verProducto,
  crearPublicacion,
  crearComentario,
  darMeGusta,
  seguir,
  verPerfil,
  guardarMiPerfil,
};
