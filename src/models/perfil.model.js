const mongoose = require("mongoose");
const { entero } = require("../utils/validators");

const perfilSchema = new mongoose.Schema(
  {
    usuario_id: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true, unique: true },
    usuario: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^@[a-z0-9_.]{2,29}$/, "El usuario debe ser @ + 2 a 29 caracteres (a-z, 0-9, _ .)"],
    },
    bio: { type: String, trim: true, maxlength: 200 },
    foto: { type: String, trim: true, minlength: 1, maxlength: 200 },
    tipo_piel: { type: String, enum: ["seca", "grasa", "mixta", "normal", "sensible"] },
    seguidores: { type: Number, min: 0, default: 0, validate: entero }, // contador
    siguiendo: { type: Number, min: 0, default: 0, validate: entero },  // contador
  },
  { collection: "perfiles", versionKey: false }
);

module.exports = mongoose.model("Perfil", perfilSchema);
