const Perfil = require("../models/perfil.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Perfil, "Perfil", { populate: "usuario_id", orden: "usuario" });
