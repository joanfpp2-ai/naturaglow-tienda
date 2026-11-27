const mongoose = require("mongoose");

const notificacionSchema = new mongoose.Schema(
  {
    usuario_id: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
    tipo: { type: String, enum: ["pedido", "promocion", "social"] },
    texto: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    leida: { type: Boolean, default: false },
    fecha: { type: Date, default: Date.now },
  },
  { collection: "notificaciones", versionKey: false }
);

notificacionSchema.index({ usuario_id: 1, leida: 1 });

module.exports = mongoose.model("Notificacion", notificacionSchema);
