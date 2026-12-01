// Catálogo: todos los productos con filtro por categoría y orden

const CATEGORIAS = ["Cuidado facial", "Cuidado capilar", "Aromaterapia"];
let categoriaElegida = ""; // "" = todas

function crearFiltros() {
  let html = `<button class="filtro filtro-activo" onclick="filtrar('', this)">Todos</button>`;
  for (const categoria of CATEGORIAS) {
    html += `<button class="filtro" onclick="filtrar('${categoria}', this)">${categoria}</button>`;
  }
  document.getElementById("filtros").innerHTML = html;
}

function filtrar(categoria, boton) {
  categoriaElegida = categoria;
  for (const otro of document.querySelectorAll(".filtro")) {
    otro.className = "filtro";
  }
  boton.className = "filtro filtro-activo";
  mostrarProductos();
}

function mostrarProductos() {
  let lista = PRODUCTOS.filter((p) => categoriaElegida === "" || p.categoria === categoriaElegida);

  const orden = document.getElementById("orden").value;
  if (orden === "barato") {
    lista.sort((a, b) => a.precio - b.precio);
  } else if (orden === "caro") {
    lista.sort((a, b) => b.precio - a.precio);
  } else {
    lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  document.getElementById("rejilla").innerHTML = lista.map(htmlTarjeta).join("");
  document.getElementById("conteo").textContent = lista.length + " productos";
}

async function cargarCatalogo() {
  try {
    PRODUCTOS = await peticion("/tienda/productos");
    crearFiltros();
    mostrarProductos();
  } catch (error) {
    document.getElementById("rejilla").innerHTML = `<p>${error.message}</p>`;
  }
}

cargarCatalogo();
