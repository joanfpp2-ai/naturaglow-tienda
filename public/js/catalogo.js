crearEncabezado("tienda");

let productos = [];
let categoria = "Todas";
const CATEGORIAS = ["Todas", "Cuidado facial", "Cuidado capilar", "Aromaterapia"];

async function iniciar() {
  try {
    productos = await cargarCatalogo();
    mostrarCategorias();
    mostrarProductos();
  } catch (error) {
    document.getElementById("productos").innerHTML = `<p class="vacio">${limpiar(error.message)}</p>`;
  }
  cargarCupones();
}

// Promociones activas: se muestran como cupones en la portada
async function cargarCupones() {
  try {
    const { data } = await peticion("/promociones?activa=true");
    const hoy = new Date();
    const vigentes = data.filter((p) => (!p.inicio || new Date(p.inicio) <= hoy) && (!p.fin || new Date(p.fin) >= hoy));
    document.getElementById("cupones").innerHTML = vigentes
      .map((p) => `<span class="cupon"><strong>${limpiar(p.codigo)}</strong> · ${limpiar(p.descripcion || "")}</span>`)
      .join("");
  } catch {
    // los cupones son opcionales
  }
}

function mostrarCategorias() {
  document.getElementById("categorias").innerHTML = CATEGORIAS.map(
    (c) => `<button class="chip ${c === categoria ? "activo" : ""}" onclick="elegirCategoria('${c}')">${c}</button>`
  ).join("");
}

function elegirCategoria(c) {
  categoria = c;
  mostrarCategorias();
  mostrarProductos();
}

function mostrarProductos() {
  const texto = valor("buscar").toLowerCase();
  const orden = valor("orden");

  let lista = productos.filter((p) => {
    const enCategoria = categoria === "Todas" || p.categoria === categoria;
    const enTexto = (p.nombre + " " + (p.ingredientes || []).join(" ")).toLowerCase().includes(texto);
    return enCategoria && enTexto;
  });

  if (orden === "menor") lista.sort((a, b) => a.precio - b.precio);
  else if (orden === "mayor") lista.sort((a, b) => b.precio - a.precio);
  else lista.sort((a, b) => a.nombre.localeCompare(b.nombre));

  const contenedor = document.getElementById("productos");
  if (lista.length === 0) {
    contenedor.innerHTML = '<p class="vacio">No encontramos productos con ese filtro.</p>';
    return;
  }

  contenedor.innerHTML = lista
    .map(
      (p) => `
      <article class="producto">
        <a class="foto" href="producto.html?id=${p._id}">
          <img src="${imagenDe(p)}" alt="${limpiar(p.nombre)}" loading="lazy">
          ${insigniaStock(p.stock)}
        </a>
        <div class="cuerpo">
          <span class="categoria">${limpiar(p.categoria)}</span>
          <h3><a href="producto.html?id=${p._id}">${limpiar(p.nombre)}</a></h3>
          <span class="ingredientes">${limpiar((p.ingredientes || []).join(", "))}</span>
          <div class="pie">
            <span class="precio">${soles(p.precio)}</span>
            <button class="boton" ${p.stock === 0 ? "disabled" : ""} onclick="agregarAlCarrito('${p._id}', 1, ${p.stock})">
              ${p.stock === 0 ? "Agotado" : "Agregar"}
            </button>
          </div>
        </div>
      </article>`
    )
    .join("");
}

document.getElementById("buscar").addEventListener("input", mostrarProductos);
document.getElementById("orden").addEventListener("change", mostrarProductos);
iniciar();
