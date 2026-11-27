const mongoose = require("mongoose");
const { CELULAR_PE } = require("../utils/validators");

const metodoPagoSchema = new mongoose.Schema(
  {
    usuario_id: { type: mongoose.Schema.Types.ObjectId, ref: "Usuario", required: true },
    tipo: { type: String, required: true, enum: ["tarjeta", "yape", "plin"] },
    // Solo para tipo "tarjeta"
    marca: { type: String, enum: ["Visa", "Mastercard", "American Express", "Diners Club"] },
    ultimos_digitos: {
      type: String,
      match: [/^[0-9]{4}$/, "Solo los últimos 4 dígitos, nunca el número completo"],
    },
    // Solo para tipo "yape" / "plin"
    numero: {
      type: String,
      trim: true,
      match: [CELULAR_PE, "Número inválido (9 dígitos, empieza con 9)"],
    },
    predeterminado: { type: Boolean, default: false },
  },
  { collection: "metodos_pago", versionKey: false }
);

// Replica la regla oneOf de la BD:
//   tarjeta     => marca + ultimos_digitos, sin numero
//   yape / plin => numero, sin marca ni ultimos_digitos
metodoPagoSchema.pre("validate", function () {
  if (this.tipo === "tarjeta") {
    if (!this.marca || !this.ultimos_digitos) {
      this.invalidate("tipo", "Una tarjeta requiere 'marca' y 'ultimos_digitos'");
    }
    if (this.numero) this.invalidate("numero", "Una tarjeta no lleva 'numero'");
  } else if (this.tipo === "yape" || this.tipo === "plin") {
    if (!this.numero) this.invalidate("numero", `${this.tipo} requiere 'numero'`);
    if (this.marca || this.ultimos_digitos) {
      this.invalidate("tipo", `${this.tipo} no lleva 'marca' ni 'ultimos_digitos'`);
    }
  }
});

module.exports = mongoose.model("MetodoPago", metodoPagoSchema);
