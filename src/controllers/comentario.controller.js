const Comentario = require("../models/comentario.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Comentario, "Comentario", { populate: ["usuario_id", "publicacion_id"], orden: "-fecha" });
