// Express 5 envía aquí los errores de funciones async automáticamente
module.exports = (err, req, res, next) => {
  // Validación de Mongoose (antes de llegar a la BD)
  if (err.name === "ValidationError") {
    const errores = Object.fromEntries(
      Object.entries(err.errors).map(([campo, e]) => [
        campo,
        e.name === "CastError" ? `Valor inválido para '${campo}'` : e.message,
      ])
    );
    return res.status(400).json({ error: "Datos inválidos", errores });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ error: `Valor inválido para '${err.path}'` });
  }
  // El validador $jsonSchema de MongoDB rechazó el documento
  if (err.code === 121) {
    return res.status(400).json({
      error: "El documento no cumple las reglas de la base de datos",
      detalle: err.errInfo?.details,
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: "Registro duplicado", campos: err.keyValue });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "JSON mal formado" });
  }
  // Errores lanzados a propósito con err.status
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: "Error interno del servidor" });
};
