const mongoose = require("mongoose");

const comentarioSchema = new mongoose.Schema(
  {
    publicacion_id: { type: mongoose.Schema.Types.ObjectId, ref: "Publicacion", required: true },
    usuario_id: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
    texto: { type: String, required: true, trim: true, minlength: 1, maxlength: 300 },
    fecha: { type: Date, default: Date.now },
  },
  { collection: "comentarios", versionKey: false }
);

comentarioSchema.index({ publicacion_id: 1 });

module.exports = mongoose.model("Comentario", comentarioSchema);
