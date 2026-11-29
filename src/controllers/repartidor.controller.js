const Repartidor = require("../models/repartidor.model");
const Pedido = require("../models/pedido.model");
const crud = require("./crud.factory");

// No se puede eliminar un repartidor que tiene pedidos asignados
module.exports = crud(Repartidor, "Repartidor", {
  orden: "nombre",
  dependencias: [[Pedido, "repartidor_id", "pedidos"]],
});
