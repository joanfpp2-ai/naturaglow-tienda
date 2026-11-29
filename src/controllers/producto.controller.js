const Producto = require("../models/producto.model");
const Inventario = require("../models/inventario.model");
const Pedido = require("../models/pedido.model");
const Publicacion = require("../models/publicacion.model");
const crud = require("./crud.factory");

// No se puede eliminar un producto que tiene inventario, pedidos o publicaciones
module.exports = crud(Producto, "Producto", {
  orden: "nombre",
  dependencias: [
    [Inventario, "producto_id", "inventario"],
    [Pedido, "items.producto_id", "pedidos"],
    [Publicacion, "producto_id", "publicaciones"],
  ],
});
