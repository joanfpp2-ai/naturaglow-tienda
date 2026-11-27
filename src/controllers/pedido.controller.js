const Pedido = require("../models/pedido.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Pedido, "Pedido", { populate: ["usuario_id", "metodo_pago_id", "repartidor_id", "items.producto_id"], orden: "-fecha" });
