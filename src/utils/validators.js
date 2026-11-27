// Reglas compartidas que replican los validadores $jsonSchema de NATURAGLOW_DB

const CATEGORIAS = ["Cuidado facial", "Cuidado capilar", "Aromaterapia"];
const CELULAR_PE = /^9[0-9]{8}$/; // celular peruano: 9 dígitos y empieza con 9

const entero = {
  validator: Number.isInteger,
  message: "{PATH} debe ser un número entero",
};

const mayorQueCero = {
  validator: (v) => v > 0,
  message: "{PATH} debe ser mayor que 0",
};

module.exports = { CATEGORIAS, CELULAR_PE, entero, mayorQueCero };
