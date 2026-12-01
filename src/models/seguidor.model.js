const mongoose = require("mongoose");

const { ObjectId } = mongoose.Schema.Types;

// seguidor_id sigue a seguido_id
const seguidorSchema = new mongoose.Schema(
  {
    seguidor_id: { type: ObjectId, ref: "Usuario", required: true },
    seguido_id: { type: ObjectId, ref: "Usuario", required: true },
    fecha: { type: Date, default: Date.now },
  },
  { collection: "seguidores", versionKey: false }
);

seguidorSchema.index({ seguidor_id: 1, seguido_id: 1 }, { unique: true });
seguidorSchema.index({ seguido_id: 1 });

module.exports = mongoose.model("Seguidor", seguidorSchema);
