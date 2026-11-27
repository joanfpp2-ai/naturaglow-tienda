const mongoose = require("mongoose");
const { entero } = require("../utils/validators");

const inventarioSchema = new mongoose.Schema(
  {
    producto_id: { type: mongoose.Schema.Types.ObjectId, ref: "Producto", required: true },
    almacen: { type: String, required: true, enum: ["Lima Centro", "Lima Sur"] },
    stock: { type: Number, required: true, min: 0, validate: entero },
    stock_minimo: { type: Number, min: 0, validate: entero },
    ultima_reposicion: { type: Date },
  },
  { collection: "inventario", versionKey: false }
);

// Un producto solo tiene un registro por almacén
inventarioSchema.index({ producto_id: 1, almacen: 1 }, { unique: true });

module.exports = mongoose.model("Inventario", inventarioSchema);
