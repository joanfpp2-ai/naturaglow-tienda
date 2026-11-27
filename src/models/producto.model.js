const mongoose = require("mongoose");
const { CATEGORIAS, mayorQueCero } = require("../utils/validators");

const productoSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    categoria: { type: String, required: true, enum: CATEGORIAS },
    precio: { type: Number, required: true, validate: mayorQueCero },
    organico: { type: Boolean, default: false },
    envase: { type: String, enum: ["tarro", "gotero", "botella"] },
    imagen: { type: String, trim: true, minlength: 1, maxlength: 200 },
    ingredientes: {
      type: [{ type: String, trim: true, minlength: 2, maxlength: 60 }],
      default: undefined, // no crear [] vacío: la BD exige al menos 1 si el campo existe
      validate: {
        validator: (arr) => arr.length >= 1 && new Set(arr).size === arr.length,
        message: "ingredientes debe tener al menos 1 elemento y sin repetidos",
      },
    },
  },
  { collection: "productos", versionKey: false }
);

module.exports = mongoose.model("Producto", productoSchema);
