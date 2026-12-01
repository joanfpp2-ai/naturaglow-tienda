const mongoose = require("mongoose");
const { CELULAR_PE } = require("../utils/validators");

const usuarioSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
      match: [/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Email inválido"],
      unique: true,
    },
    // Hash bcrypt. Nunca se devuelve en las consultas (select: false)
    password_hash: { type: String, minlength: 20, maxlength: 255, select: false },
    telefono: {
      type: String,
      trim: true,
      match: [CELULAR_PE, "Teléfono inválido (9 dígitos, empieza con 9)"],
    },
    rol: { type: String, required: true, enum: ["cliente", "admin", "sistema"], default: "cliente" },
    activo: { type: Boolean, default: true },
    fecha_registro: { type: Date, default: Date.now },
  },
  {
    collection: "usuarios",
    versionKey: false,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password_hash;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model("Usuario", usuarioSchema);
