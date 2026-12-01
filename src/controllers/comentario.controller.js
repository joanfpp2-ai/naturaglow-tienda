const Comentario = require("../models/comentario.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Comentario, "Comentario", { populate: [{ path: "usuario_id", select: "nombre" }, "publicacion_id"], orden: "-fecha" });
