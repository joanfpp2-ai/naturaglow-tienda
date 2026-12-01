const Pedido = require("../models/pedido.model");
const Notificacion = require("../models/notificacion.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
const base = crud(Pedido, "Pedido", { populate: ["usuario_id", "metodo_pago_id", "repartidor_id", "items.producto_id"], orden: "-fecha" });

// Mensaje que recibe el cliente cuando el admin cambia el estado de su pedido
const AVISOS = {
  enviado: "Tu pedido ya está en camino.",
  entregado: "Tu pedido fue entregado. ¡Gracias por comprar en NaturaGlow!",
  cancelado: "Tu pedido fue cancelado. Escríbenos si tienes dudas.",
};

// PUT /api/pedidos/:id  ->  actualiza como siempre y, si cambió el estado, avisa al cliente
async function actualizar(req, res) {
  const antes = await Pedido.findById(req.params.id).catch(() => null);
  await base.actualizar(req, res);

  const nuevoEstado = req.body && req.body.estado;
  if (antes && res.statusCode === 200 && nuevoEstado !== antes.estado && AVISOS[nuevoEstado]) {
    await Notificacion.create({ usuario_id: antes.usuario_id, tipo: "pedido", texto: AVISOS[nuevoEstado] });
  }
}

module.exports = { ...base, actualizar };
