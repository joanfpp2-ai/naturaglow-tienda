// Portada de la tienda: muestra los primeros 4 productos

async function cargarDestacados() {
  const caja = document.getElementById("destacados");
  try {
    PRODUCTOS = await peticion("/tienda/productos");
    caja.innerHTML = PRODUCTOS.slice(0, 4).map(htmlTarjeta).join("");
  } catch (error) {
    caja.innerHTML = `<p>${error.message}</p>`;
  }
}

cargarDestacados();
