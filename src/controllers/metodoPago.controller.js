const MetodoPago = require("../models/metodoPago.model");
const Pedido = require("../models/pedido.model");
const crud = require("./crud.factory");

// No se puede eliminar un método de pago que ya se usó en pedidos
module.exports = crud(MetodoPago, "Método de pago", {
  populate: "usuario_id",
  dependencias: [[Pedido, "metodo_pago_id", "pedidos"]],
});
