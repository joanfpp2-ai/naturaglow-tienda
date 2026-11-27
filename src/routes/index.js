const { Router } = require("express");

const router = Router();

router.use("/usuarios", require("./usuario.routes"));
router.use("/productos", require("./producto.routes"));
router.use("/repartidores", require("./repartidor.routes"));
router.use("/promociones", require("./promocion.routes"));
router.use("/pedidos", require("./pedido.routes"));
router.use("/perfiles", require("./perfil.routes"));
router.use("/metodos-pago", require("./metodoPago.routes"));
router.use("/notificaciones", require("./notificacion.routes"));
router.use("/publicaciones", require("./publicacion.routes"));
router.use("/comentarios", require("./comentario.routes"));
router.use("/inventario", require("./inventario.routes"));

module.exports = router;
