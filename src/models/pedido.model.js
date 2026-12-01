const mongoose = require("mongoose");
const { entero, mayorQueCero } = require("../utils/validators");

const { ObjectId } = mongoose.Schema.Types;

// _id: false porque la BD no permite campos extra dentro de cada item
const itemSchema = new mongoose.Schema(
  {
    producto_id: { type: ObjectId, ref: "Producto", required: true },
    cantidad: { type: Number, required: true, min: 1, max: 99, validate: entero },
    precio_unitario: { type: Number, required: true, validate: mayorQueCero },
  },
  { _id: false }
);

const pedidoSchema = new mongoose.Schema(
  {
    usuario_id: { type: ObjectId, ref: "Usuario", required: true },
    metodo_pago_id: { type: ObjectId, ref: "MetodoPago", required: true },
    repartidor_id: { type: ObjectId, ref: "Repartidor", default: null }, // null = sin repartidor asignado
    items: {
      type: [itemSchema],
      validate: {
        validator: (arr) => arr.length >= 1,
        message: "El pedido debe tener al menos 1 item",
      },
    },
    subtotal: { type: Number, min: 0 },
    envio: { type: Number, min: 0 },
    descuento: { type: Number, min: 0 },          // lo que se descontó con un código
    codigo_promocion: { type: String, trim: true }, // el código que usó el cliente
    total: { type: Number, required: true, min: 0 },
    estado: {
      type: String,
      required: true,
      enum: ["pendiente", "pagado", "enviado", "entregado", "cancelado"],
      default: "pendiente",
    },
    direccion: { type: String, required: true, trim: true, minlength: 5, maxlength: 200 },
    fecha: { type: Date, default: Date.now },
    fecha_pago: { type: Date },
  },
  { collection: "pedidos", versionKey: false }
);

pedidoSchema.index({ usuario_id: 1 });
pedidoSchema.index({ repartidor_id: 1, estado: 1 });

module.exports = mongoose.model("Pedido", pedidoSchema);
