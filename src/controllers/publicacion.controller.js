const Publicacion = require("../models/publicacion.model");
const Comentario = require("../models/comentario.model");
const crud = require("./crud.factory");

// No se puede eliminar una publicación que tiene comentarios
module.exports = crud(Publicacion, "Publicación", {
  populate: [{ path: "usuario_id", select: "nombre" }, "producto_id"],
  orden: "-fecha",
  dependencias: [[Comentario, "publicacion_id", "comentarios"]],
});
