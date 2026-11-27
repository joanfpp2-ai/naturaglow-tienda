const mongoose = require("mongoose");
const { CATEGORIAS, mayorQueCero } = require("../utils/validators");

const promocionSchema = new mongoose.Schema(
  {
    codigo: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      match: [/^[A-Z0-9]{4,20}$/, "El código debe tener 4 a 20 letras mayúsculas o números"],
    },
    descripcion: { type: String, trim: true, minlength: 5, maxlength: 150 },
    descuento: { type: Number, required: true, validate: mayorQueCero },
    tipo: { type: String, required: true, enum: ["porcentaje", "envio"] },
    categoria: { type: String, enum: CATEGORIAS }, // si falta, aplica a todo
    monto_minimo: { type: Number, min: 0 },
    inicio: { type: Date },
    fin: { type: Date },
    activa: { type: Boolean, default: true },
  },
  { collection: "promociones", versionKey: false }
);

// Replica el $expr de la BD: fin > inicio  y  porcentaje <= 100
promocionSchema.pre("validate", function () {
  if (this.inicio && this.fin && this.fin <= this.inicio) {
    this.invalidate("fin", "La fecha 'fin' debe ser posterior a 'inicio'");
  }
  if (this.tipo === "porcentaje" && this.descuento > 100) {
    this.invalidate("descuento", "Un descuento porcentual no puede superar 100");
  }
});

module.exports = mongoose.model("Promocion", promocionSchema);
