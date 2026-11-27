const Promocion = require("../models/promocion.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Promocion, "Promoción", { orden: "-inicio" });
