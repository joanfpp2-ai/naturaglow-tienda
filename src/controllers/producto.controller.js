const Producto = require("../models/producto.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Producto, "Producto", { orden: "nombre" });
