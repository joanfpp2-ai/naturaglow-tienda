const mongoose = require("mongoose");

const { ObjectId } = mongoose.Schema.Types;

// Me gusta de una publicación:  { publicacion_id, usuario_id }
// Me gusta de un comentario:    { publicacion_id, comentario_id, usuario_id }
const meGustaSchema = new mongoose.Schema(
  {
    publicacion_id: { type: ObjectId, ref: "Publicacion", required: true },
    comentario_id: { type: ObjectId, ref: "Comentario" },
    usuario_id: { type: ObjectId, ref: "Usuario", required: true },
    fecha: { type: Date, default: Date.now },
  },
  { collection: "me_gusta", versionKey: false }
);

// Una persona solo puede dar un me gusta a cada publicación o comentario
meGustaSchema.index({ publicacion_id: 1, comentario_id: 1, usuario_id: 1 }, { unique: true });

module.exports = mongoose.model("MeGusta", meGustaSchema);
