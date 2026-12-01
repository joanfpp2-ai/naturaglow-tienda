const { Router } = require("express");
const tienda = require("../controllers/tienda.controller");
const social = require("../controllers/social.controller");
const { leerSesion, requiereSesion } = require("../middlewares/sesion");

const router = Router();

// Todas las rutas leen la sesión (si la hay) para saber quién está mirando
router.use(leerSesion);

// Cualquiera puede ver la tienda y los perfiles
router.get("/productos", tienda.listarProductos);
router.get("/productos/:id", social.verProducto);
router.get("/perfiles/:id", social.verPerfil);
router.get("/promociones/:codigo", tienda.verPromocion);

// Para todo lo demás hay que haber iniciado sesión
router.post("/pedidos", requiereSesion, tienda.crearPedido);
router.post("/publicaciones", requiereSesion, social.crearPublicacion);
router.post("/comentarios", requiereSesion, social.crearComentario);
router.post("/me-gusta", requiereSesion, social.darMeGusta);
router.post("/seguir/:id", requiereSesion, social.seguir);
router.put("/mi-perfil", requiereSesion, social.guardarMiPerfil);
router.get("/notificaciones", requiereSesion, tienda.misNotificaciones);
router.put("/notificaciones/:id/leida", requiereSesion, tienda.marcarLeida);

module.exports = router;
