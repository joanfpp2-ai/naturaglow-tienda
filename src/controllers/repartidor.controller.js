const Repartidor = require("../models/repartidor.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Repartidor, "Repartidor", { orden: "nombre" });
