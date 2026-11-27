const MetodoPago = require("../models/metodoPago.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(MetodoPago, "Método de pago", { populate: "usuario_id" });
