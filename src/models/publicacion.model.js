const mongoose = require("mongoose");
const { entero } = require("../utils/validators");

const publicacionSchema = new mongoose.Schema(
  {
    usuario_id: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
    producto_id: { type: mongoose.Schema.Types.ObjectId, ref: "Producto", required: true },
    texto: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
    imagen: { type: String, trim: true, minlength: 1, maxlength: 200 },
    me_gusta: { type: Number, min: 0, default: 0, validate: entero }, // contador
    fecha: { type: Date, default: Date.now },
  },
  { collection: "publicaciones", versionKey: false }
);

publicacionSchema.index({ usuario_id: 1 });

module.exports = mongoose.model("Publicacion", publicacionSchema);
