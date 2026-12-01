crearEncabezado();

let catalogo = [];
let promo = null;

async function iniciar() {
  try {
    catalogo = await cargarCatalogo();
  } catch (error) {
    document.getElementById("lineas").innerHTML = `<p class="vacio">${limpiar(error.message)}</p>`;
    return;
  }
  const guardado = sessionStorage.getItem("ng_codigo");
  if (guardado) {
    try {
      promo = await buscarPromocion(guardado);
      document.getElementById("codigo").value = guardado;
    } catch {
      sessionStorage.removeItem("ng_codigo");
    }
  }
  mostrar();
}

// Une el carrito guardado con los datos actuales del catálogo
function lineasDelCarrito() {
  const carrito = leerCarrito().filter((l) => catalogo.some((p) => p._id === l.id));
  guardarCarrito(carrito);
  return carrito.map((l) => ({ producto: catalogo.find((p) => p._id === l.id), cantidad: l.cantidad }));
}

function mostrar() {
  const lineas = lineasDelCarrito();
  const caja = document.getElementById("lineas");

  if (lineas.length === 0) {
    caja.innerHTML = '<p class="vacio">Tu carrito está vacío. <a href="index.html">Ver productos</a></p>';
    document.getElementById("botonComprar").disabled = true;
  } else {
    caja.innerHTML = lineas
      .map(
        ({ producto: p, cantidad }) => `
        <div class="linea-carrito">
          <img src="${imagenDe(p)}" alt="">
          <div>
            <a class="nombre" href="producto.html?id=${p._id}">${limpiar(p.nombre)}</a>
            <div class="nota">${soles(p.precio)} c/u ${cantidad > p.stock ? `· <span style="color:var(--rojo)">solo quedan ${p.stock}</span>` : ""}</div>
            <button class="quitar" onclick="quitar('${p._id}')">Quitar</button>
          </div>
          <div class="cantidad">
            <button onclick="cambiar('${p._id}', -1)">−</button>
            <input value="${cantidad}" readonly>
            <button onclick="cambiar('${p._id}', 1)">+</button>
          </div>
          <strong>${soles(p.precio * cantidad)}</strong>
        </div>`
      )
      .join("");
    document.getElementById("botonComprar").disabled = false;
  }

  const montos = calcularMontos(lineas, promo);
  document.getElementById("montos").innerHTML = htmlMontos(montos, promo);
  if (montos.aviso) mostrarAlerta("mensajeCodigo", montos.aviso, "error");
}

function cambiar(id, delta) {
  const carrito = leerCarrito();
  const linea = carrito.find((l) => l.id === id);
  const producto = catalogo.find((p) => p._id === id);
  linea.cantidad = Math.max(1, Math.min(producto.stock, linea.cantidad + delta));
  guardarCarrito(carrito);
  mostrar();
}

function quitar(id) {
  guardarCarrito(leerCarrito().filter((l) => l.id !== id));
  mostrar();
}

document.getElementById("formCodigo").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const codigo = valor("codigo");
  if (!codigo) {
    promo = null;
    sessionStorage.removeItem("ng_codigo");
    mostrarAlerta("mensajeCodigo", "");
    mostrar();
    return;
  }
  try {
    promo = await buscarPromocion(codigo);
    sessionStorage.setItem("ng_codigo", promo.codigo);
    mostrarAlerta("mensajeCodigo", `Código ${promo.codigo} aplicado: ${promo.descripcion || ""}`, "exito");
  } catch (error) {
    promo = null;
    sessionStorage.removeItem("ng_codigo");
    mostrarAlerta("mensajeCodigo", error.message, "error");
  }
  mostrar();
});

function irAPagar() {
  if (exigirCliente("checkout.html")) window.location.href = "checkout.html";
}

iniciar();
