const mongoose = require("mongoose");
const { CELULAR_PE } = require("../utils/validators");

const repartidorSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    telefono: {
      type: String,
      required: true,
      trim: true,
      match: [CELULAR_PE, "Teléfono inválido (9 dígitos, empieza con 9)"],
    },
    vehiculo: { type: String, enum: ["moto", "bicicleta", "auto"] },
    zona: { type: String, trim: true, minlength: 2, maxlength: 60 },
    activo: { type: Boolean, default: true },
  },
  { collection: "repartidores", versionKey: false }
);

module.exports = mongoose.model("Repartidor", repartidorSchema);
