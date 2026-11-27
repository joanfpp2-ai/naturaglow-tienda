const Notificacion = require("../models/notificacion.model");
const crud = require("./crud.factory");

// ?populate=true en GET rellena las referencias indicadas
module.exports = crud(Notificacion, "Notificación", { orden: "-fecha" });
