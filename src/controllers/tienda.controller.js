const Producto = require("../models/producto.model");
const Inventario = require("../models/inventario.model");
const Pedido = require("../models/pedido.model");
const MetodoPago = require("../models/metodoPago.model");
const Notificacion = require("../models/notificacion.model");
const Promocion = require("../models/promocion.model");

const ENVIO = 12; // costo fijo de envío en soles

function error(status, mensaje) {
  const err = new Error(mensaje);
  err.status = status;
  return err;
}

// Suma el stock de todos los almacenes de cada producto: { idProducto: unidades }
async function stockPorProducto() {
  const registros = await Inventario.find();
  const stock = {};
  for (const registro of registros) {
    const id = String(registro.producto_id);
    stock[id] = (stock[id] || 0) + registro.stock;
  }
  return stock;
}

// GET /api/tienda/productos
async function listarProductos(req, res) {
  // collation "es": ordena "Sérum" junto a "Serum" y no al final
  const productos = await Producto.find().sort("nombre").collation({ locale: "es" }).lean();
  const stock = await stockPorProducto();

  for (const producto of productos) {
    producto.stock = stock[String(producto._id)] || 0;
  }
  res.json(productos);
}

// ---------- Códigos de promoción ----------

// Busca un código activo y vigente hoy (NATURA10, ENVIOGRATIS, ...)
async function buscarPromocion(codigo) {
  const promo = await Promocion.findOne({ codigo: String(codigo).trim().toUpperCase(), activa: true });
  const hoy = new Date();
  if (!promo || (promo.inicio && promo.inicio > hoy) || (promo.fin && promo.fin < hoy)) {
    throw error(400, "El código no existe o ya venció");
  }
  return promo;
}

// Calcula cuánto descuenta un código sobre las líneas del pedido.
// Devuelve { descuento, envio }
function aplicarPromocion(promo, lineas, subtotal) {
  if (promo.monto_minimo && subtotal < promo.monto_minimo) {
    throw error(400, `El código ${promo.codigo} aplica desde S/ ${promo.monto_minimo}`);
  }
  if (promo.tipo === "envio") {
    return { descuento: 0, envio: 0 };
  }
  // tipo "porcentaje": solo sobre los productos de su categoría (o todos si no tiene)
  let base = 0;
  for (const linea of lineas) {
    if (!promo.categoria || linea.categoria === promo.categoria) {
      base = base + linea.precio_unitario * linea.cantidad;
    }
  }
  if (base === 0) throw error(400, `El código ${promo.codigo} solo aplica a ${promo.categoria}`);
  return { descuento: Math.round(base * promo.descuento) / 100, envio: ENVIO };
}

// GET /api/tienda/promociones/:codigo   (el carrito lo usa para mostrar el descuento antes de pagar)
async function verPromocion(req, res) {
  const promo = await buscarPromocion(req.params.codigo);
  res.json({
    codigo: promo.codigo,
    descripcion: promo.descripcion,
    tipo: promo.tipo,
    descuento: promo.descuento,
    categoria: promo.categoria,
    monto_minimo: promo.monto_minimo,
  });
}

// Busca un método de pago igual del usuario; si no tiene, lo crea
async function obtenerMetodoPago(usuarioId, pago) {
  const datos = { usuario_id: usuarioId, tipo: pago.tipo };
  if (pago.tipo === "tarjeta") {
    datos.marca = pago.marca;
    datos.ultimos_digitos = pago.ultimos_digitos;
  } else {
    datos.numero = pago.numero;
  }

  const existente = await MetodoPago.findOne(datos);
  if (existente) return existente;
  return MetodoPago.create(datos);
}

// POST /api/tienda/pedidos
// Recibe: { items: [{ producto_id, cantidad }], direccion, pago: { tipo, numero | marca + ultimos_digitos }, codigo_promocion }
async function crearPedido(req, res) {
  const { items, direccion, pago, codigo_promocion } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    throw error(400, "El carrito está vacío");
  }
  if (!pago || !["tarjeta", "yape", "plin"].includes(pago.tipo)) {
    throw error(400, "Elige un método de pago");
  }

  // Los precios se toman de la base de datos, no de lo que manda el navegador
  const lineas = [];
  let subtotal = 0;

  for (const item of items) {
    const producto = await Producto.findById(item.producto_id);
    if (!producto) throw error(400, "Uno de los productos ya no existe");

    const cantidad = Number(item.cantidad);
    const almacen = await Inventario.findOne({ producto_id: producto._id, stock: { $gte: cantidad } });
    if (!almacen) throw error(400, `No hay stock suficiente de "${producto.nombre}"`);

    lineas.push({ producto_id: producto._id, cantidad: cantidad, precio_unitario: producto.precio, categoria: producto.categoria, almacen: almacen });
    subtotal = subtotal + producto.precio * cantidad;
  }

  subtotal = Math.round(subtotal * 100) / 100;

  // Código de promoción (opcional)
  let descuento = 0;
  let envio = ENVIO;
  let promo = null;
  if (codigo_promocion) {
    promo = await buscarPromocion(codigo_promocion);
    ({ descuento, envio } = aplicarPromocion(promo, lineas, subtotal));
  }
  const total = Math.round((subtotal - descuento + envio) * 100) / 100;

  const metodo = await obtenerMetodoPago(req.usuario.id, pago);

  const pedido = await Pedido.create({
    usuario_id: req.usuario.id,
    metodo_pago_id: metodo._id,
    items: lineas.map((l) => ({ producto_id: l.producto_id, cantidad: l.cantidad, precio_unitario: l.precio_unitario })),
    subtotal: subtotal,
    envio: envio,
    descuento: descuento || undefined,
    codigo_promocion: promo ? promo.codigo : undefined,
    total: total,
    estado: "pagado",
    direccion: direccion,
    fecha_pago: new Date(),
  });

  // Se descuenta el stock del almacén que tenía unidades
  for (const linea of lineas) {
    await Inventario.updateOne({ _id: linea.almacen._id }, { $inc: { stock: -linea.cantidad } });
  }

  await Notificacion.create({
    usuario_id: req.usuario.id,
    tipo: "pedido",
    texto: `Tu pedido de S/ ${pedido.total.toFixed(2)} fue registrado y está pagado.`,
  });

  res.status(201).json(pedido);
}

// ---------- Notificaciones del cliente ----------

// GET /api/tienda/notificaciones   -> las del usuario que inició sesión
async function misNotificaciones(req, res) {
  const lista = await Notificacion.find({ usuario_id: req.usuario.id }).sort("-fecha").limit(20);
  res.json(lista);
}

// PUT /api/tienda/notificaciones/:id/leida   -> solo puede marcar las suyas
async function marcarLeida(req, res) {
  const resultado = await Notificacion.updateOne({ _id: req.params.id, usuario_id: req.usuario.id }, { $set: { leida: true } });
  if (resultado.matchedCount === 0) throw error(404, "Notificación no encontrada");
  res.json({ mensaje: "Notificación leída" });
}

module.exports = { listarProductos, crearPedido, stockPorProducto, verPromocion, misNotificaciones, marcarLeida };
