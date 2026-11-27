const Publicacion = require("../models/publicacion.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Publicacion, "Publicación", { populate: ["usuario_id", "producto_id"], orden: "-fecha" });
