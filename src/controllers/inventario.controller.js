const Inventario = require("../models/inventario.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Inventario, "Inventario", { populate: "producto_id" });
