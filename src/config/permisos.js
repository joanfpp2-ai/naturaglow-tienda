// Quién puede hacer qué en cada recurso de la API.
//   "publico"  = no necesita iniciar sesión
//   propio     = campo que guarda al dueño; un cliente solo ve y toca lo suyo
//   propioEn   = operaciones en las que se aplica esa regla al cliente
//
// Roles: cliente (compra en la tienda), admin (productos, inventario y pedidos)
// y sistema (administrador general, ve y gestiona todo).

const TODOS = ["cliente", "admin", "sistema"];
const GESTION = ["admin", "sistema"];

module.exports = {
  productos: { leer: "publico", crear: GESTION, editar: GESTION, borrar: GESTION },
  inventario: { leer: "publico", crear: GESTION, editar: GESTION, borrar: GESTION },
  promociones: { leer: "publico", crear: GESTION, editar: GESTION, borrar: GESTION },
  repartidores: { leer: GESTION, crear: GESTION, editar: GESTION, borrar: GESTION },

  pedidos: {
    leer: TODOS, crear: TODOS, editar: GESTION, borrar: ["sistema"],
    propio: "usuario_id", propioEn: ["leer", "crear"],
  },
  "metodos-pago": {
    leer: ["cliente", "sistema"], crear: ["cliente", "sistema"], editar: ["cliente", "sistema"], borrar: ["cliente", "sistema"],
    propio: "usuario_id", propioEn: ["leer", "crear", "editar", "borrar"],
  },
  notificaciones: {
    leer: TODOS, crear: GESTION, editar: TODOS, borrar: ["cliente", "sistema"],
    propio: "usuario_id", propioEn: ["leer", "editar", "borrar"],
  },
  perfiles: {
    leer: TODOS, crear: ["cliente", "sistema"], editar: ["cliente", "sistema"], borrar: ["sistema"],
    propio: "usuario_id", propioEn: ["leer", "crear", "editar"],
  },
  publicaciones: {
    leer: "publico", crear: TODOS, editar: ["cliente", "sistema"], borrar: TODOS,
    propio: "usuario_id", propioEn: ["crear", "editar", "borrar"],
  },
  comentarios: {
    leer: "publico", crear: TODOS, editar: ["cliente", "sistema"], borrar: TODOS,
    propio: "usuario_id", propioEn: ["crear", "editar", "borrar"],
  },
  // crear = registro en la tienda (siempre como cliente, salvo que lo haga sistema)
  usuarios: { leer: GESTION, crear: "publico", editar: ["sistema"], borrar: ["sistema"] },
};
