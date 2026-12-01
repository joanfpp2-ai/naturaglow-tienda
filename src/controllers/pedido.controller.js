const mongoose = require("mongoose");
const Pedido = require("../models/pedido.model");
const Producto = require("../models/producto.model");
const Inventario = require("../models/inventario.model");
const MetodoPago = require("../models/metodoPago.model");
const Promocion = require("../models/promocion.model");
const Notificacion = require("../models/notificacion.model");
const crud = require("./crud.factory");

const base = crud(Pedido, "Pedido", {
  populate: ["usuario_id", "metodo_pago_id", "repartidor_id", "items.producto_id"],
  orden: "-fecha",
});

const ENVIO = 10;            // costo de envío en soles
const ENVIO_GRATIS_DESDE = 150;
const redondear = (n) => Math.round(n * 100) / 100;

const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });

// Revisa que una promoción esté activa y vigente hoy
const promocionVigente = async (codigo) => {
  const promo = await Promocion.findOne({ codigo: String(codigo).toUpperCase().trim(), activa: true });
  const hoy = new Date();
  if (!promo || (promo.inicio && promo.inicio > hoy) || (promo.fin && promo.fin < hoy)) {
    throw error(400, "El código de promoción no es válido o ya venció");
  }
  return promo;
};

// Compra hecha por un cliente desde la tienda.
// El precio, el descuento, el envío y el total se calculan aquí, nunca en el navegador.
const comprar = async (req, res) => {
  const { items, metodo_pago_id, direccion, codigo_promocion } = req.body || {};
  const usuarioId = req.usuario.id;

  if (!Array.isArray(items) || items.length === 0) throw error(400, "El carrito está vacío");

  // 1. Productos y precios reales
  const ids = items.map((i) => i.producto_id);
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw error(400, "Hay un producto inválido en el carrito");
  const productos = await Producto.find({ _id: { $in: ids } });
  const porId = new Map(productos.map((p) => [String(p._id), p]));

  const lineas = items.map((i) => {
    const producto = porId.get(String(i.producto_id));
    const cantidad = Number(i.cantidad);
    if (!producto) throw error(400, "Uno de los productos ya no existe");
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 99) throw error(400, `Cantidad inválida para ${producto.nombre}`);
    return { producto, cantidad };
  });

  // 2. Stock disponible (suma de todos los almacenes)
  for (const { producto, cantidad } of lineas) {
    const [fila] = await Inventario.aggregate([
      { $match: { producto_id: producto._id } },
      { $group: { _id: null, stock: { $sum: "$stock" } } },
    ]);
    const disponible = fila ? fila.stock : 0;
    if (disponible < cantidad) throw error(409, `Solo quedan ${disponible} unidades de ${producto.nombre}`);
  }

  // 3. El método de pago debe ser del cliente
  if (!mongoose.isValidObjectId(metodo_pago_id)) throw error(400, "Elige un método de pago");
  const metodo = await MetodoPago.findOne({ _id: metodo_pago_id, usuario_id: usuarioId });
  if (!metodo) throw error(400, "El método de pago no es válido");

  // 4. Montos
  const subtotal = redondear(lineas.reduce((s, l) => s + l.producto.precio * l.cantidad, 0));
  let descuento = 0;
  let envio = subtotal >= ENVIO_GRATIS_DESDE ? 0 : ENVIO;
  let codigo;

  if (codigo_promocion) {
    const promo = await promocionVigente(codigo_promocion);
    codigo = promo.codigo;
    if (promo.monto_minimo && subtotal < promo.monto_minimo) {
      throw error(400, `El código ${promo.codigo} aplica desde S/ ${promo.monto_minimo}`);
    }
    if (promo.tipo === "envio") {
      envio = 0;
    } else {
      const base = lineas
        .filter((l) => !promo.categoria || l.producto.categoria === promo.categoria)
        .reduce((s, l) => s + l.producto.precio * l.cantidad, 0);
      if (base === 0) throw error(400, `El código ${promo.codigo} solo aplica a ${promo.categoria}`);
      descuento = redondear((base * promo.descuento) / 100);
    }
  }

  const total = redondear(subtotal - descuento + envio);

  // 5. Se guarda el pedido (el pago es simulado: queda como pagado)
  const pedido = await Pedido.create({
    usuario_id: usuarioId,
    metodo_pago_id: metodo._id,
    items: lineas.map((l) => ({ producto_id: l.producto._id, cantidad: l.cantidad, precio_unitario: l.producto.precio })),
    subtotal,
    envio,
    ...(descuento > 0 ? { descuento } : {}),
    ...(codigo ? { codigo_promocion: codigo } : {}),
    total,
    estado: "pagado",
    direccion,
    fecha_pago: new Date(),
  });

  // 6. Se descuenta el stock, primero del almacén con más unidades
  for (const { producto, cantidad } of lineas) {
    let falta = cantidad;
    const filas = await Inventario.find({ producto_id: producto._id, stock: { $gt: 0 } }).sort({ stock: -1 });
    for (const fila of filas) {
      if (falta === 0) break;
      const sacar = Math.min(falta, fila.stock);
      await Inventario.updateOne({ _id: fila._id, stock: { $gte: sacar } }, { $inc: { stock: -sacar } });
      falta -= sacar;
    }
  }

  // 7. Aviso para el cliente
  await Notificacion.create({
    usuario_id: usuarioId,
    tipo: "pedido",
    texto: `Recibimos tu pedido por S/ ${total.toFixed(2)}. Ya está pagado y pronto lo enviaremos.`,
  });

  res.status(201).json(pedido);
};

const AVISOS = {
  enviado: "Tu pedido ya está en camino.",
  entregado: "Tu pedido fue entregado. ¡Gracias por comprar en NaturaGlow!",
  cancelado: "Tu pedido fue cancelado. Escríbenos si tienes dudas.",
};

module.exports = {
  ...base,

  // Un cliente compra desde la tienda; admin y sistema pueden registrar pedidos completos desde el panel
  crear: async (req, res) => (req.usuario.rol === "cliente" ? comprar(req, res) : base.crear(req, res)),

  // Cuando el admin cambia el estado, se avisa al cliente
  actualizar: async (req, res) => {
    const antes = mongoose.isValidObjectId(req.params.id) ? await Pedido.findById(req.params.id).lean() : null;
    await base.actualizar(req, res);
    const nuevo = req.body && req.body.estado;
    if (antes && res.statusCode === 200 && nuevo && nuevo !== antes.estado && AVISOS[nuevo]) {
      await Notificacion.create({ usuario_id: antes.usuario_id, tipo: "pedido", texto: AVISOS[nuevo] });
    }
  },
};
