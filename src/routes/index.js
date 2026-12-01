const { Router } = require("express");
const { permisos } = require("../middlewares/auth");

const router = Router();

// Inicio de sesión (público)
router.use("/auth", require("./auth.routes"));

// Cada recurso pasa primero por sus permisos (ver config/permisos.js)
const recursos = [
  ["usuarios", "usuario"],
  ["productos", "producto"],
  ["repartidores", "repartidor"],
  ["promociones", "promocion"],
  ["pedidos", "pedido"],
  ["perfiles", "perfil"],
  ["metodos-pago", "metodoPago"],
  ["notificaciones", "notificacion"],
  ["publicaciones", "publicacion"],
  ["comentarios", "comentario"],
  ["inventario", "inventario"],
];

for (const [ruta, nombre] of recursos) {
  const Model = require(`../models/${nombre}.model`);
  router.use(`/${ruta}`, permisos(ruta, Model), require(`./${nombre}.routes`));
}

module.exports = router;
