const { Router } = require("express");
const { soloSistemaModifica } = require("../middlewares/roles");

const router = Router();

// Tienda: el admin de tienda y el administrador de sistema pueden gestionarlo todo
router.use("/productos", require("./producto.routes"));
router.use("/inventario", require("./inventario.routes"));
router.use("/pedidos", require("./pedido.routes"));
router.use("/promociones", require("./promocion.routes"));
router.use("/repartidores", require("./repartidor.routes"));

// Clientes y comunidad: el admin de tienda solo consulta, el administrador de sistema modifica
router.use("/usuarios", soloSistemaModifica, require("./usuario.routes"));
router.use("/perfiles", soloSistemaModifica, require("./perfil.routes"));
router.use("/metodos-pago", soloSistemaModifica, require("./metodoPago.routes"));
router.use("/notificaciones", soloSistemaModifica, require("./notificacion.routes"));
router.use("/publicaciones", soloSistemaModifica, require("./publicacion.routes"));
router.use("/comentarios", soloSistemaModifica, require("./comentario.routes"));

module.exports = router;
