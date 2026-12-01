let lineas = [];
let promo = null;

if (exigirCliente("checkout.html")) {
  crearEncabezado();
  iniciar();
}

async function iniciar() {
  try {
    const catalogo = await cargarCatalogo();
    lineas = leerCarrito()
      .map((l) => ({ producto: catalogo.find((p) => p._id === l.id), cantidad: l.cantidad }))
      .filter((l) => l.producto);
    if (lineas.length === 0) {
      window.location.href = "carrito.html";
      return;
    }
    const codigo = sessionStorage.getItem("ng_codigo");
    if (codigo) promo = await buscarPromocion(codigo).catch(() => null);
    mostrarResumen();
    await cargarMetodos();
  } catch (error) {
    mostrarAlerta("error", error.message);
  }
}

function mostrarResumen() {
  document.getElementById("items").innerHTML = lineas
    .map(({ producto: p, cantidad }) => `<div class="fila"><span>${cantidad} × ${limpiar(p.nombre)}</span><span>${soles(p.precio * cantidad)}</span></div>`)
    .join("");
  document.getElementById("montos").innerHTML = htmlMontos(calcularMontos(lineas, promo), promo);
}

// GET /api/metodos-pago devuelve solo los métodos del cliente que inició sesión
async function cargarMetodos(seleccionar) {
  const { data } = await peticion("/metodos-pago");
  const caja = document.getElementById("metodos");
  if (data.length === 0) {
    caja.innerHTML = '<p class="nota">Aún no tienes métodos de pago. Agrega uno abajo.</p>';
    document.getElementById("nuevoMetodo").open = true;
    return;
  }
  const elegido = seleccionar || (data.find((m) => m.predeterminado) || data[0])._id;
  caja.innerHTML = data
    .map((m) => {
      const texto = m.tipo === "tarjeta" ? `${m.marca || "Tarjeta"} terminada en ${m.ultimos_digitos}` : `${m.tipo === "yape" ? "Yape" : "Plin"} · ${m.numero}`;
      return `<label class="metodo"><input type="radio" name="metodo" value="${m._id}" ${m._id === elegido ? "checked" : ""}> ${limpiar(texto)}</label>`;
    })
    .join("");
}

function cambiarTipo() {
  const tarjeta = valor("tipo") === "tarjeta";
  document.getElementById("campoMarca").hidden = !tarjeta;
  document.getElementById("campoDigitos").hidden = !tarjeta;
  document.getElementById("campoNumero").hidden = tarjeta;
}

async function guardarMetodo() {
  const tipo = valor("tipo");
  const datos = { tipo };
  if (tipo === "tarjeta") {
    datos.marca = valor("marca");
    datos.ultimos_digitos = valor("digitos");
  } else {
    datos.numero = valor("numero");
  }
  try {
    const metodo = await peticion("/metodos-pago", "POST", datos);
    mostrarAlerta("errorMetodo", "");
    document.getElementById("nuevoMetodo").open = false;
    mostrarAviso("Método de pago guardado");
    await cargarMetodos(metodo._id);
  } catch (error) {
    mostrarAlerta("errorMetodo", error.message);
  }
}

async function pagar() {
  mostrarAlerta("error", "");
  const metodo = document.querySelector('input[name="metodo"]:checked');
  if (valor("direccion").length < 5) return mostrarAlerta("error", "Escribe tu dirección de entrega");
  if (!metodo) return mostrarAlerta("error", "Elige o agrega un método de pago");

  const boton = document.getElementById("botonPagar");
  boton.disabled = true;
  try {
    // La API calcula precios, descuento, envío y total, valida el stock y lo descuenta
    const pedido = await peticion("/pedidos", "POST", {
      items: lineas.map((l) => ({ producto_id: l.producto._id, cantidad: l.cantidad })),
      metodo_pago_id: metodo.value,
      direccion: valor("direccion"),
      ...(promo ? { codigo_promocion: promo.codigo } : {}),
    });
    guardarCarrito([]);
    sessionStorage.removeItem("ng_codigo");
    window.location.href = "mis-pedidos.html?nuevo=" + pedido._id;
  } catch (error) {
    mostrarAlerta("error", error.message);
    boton.disabled = false;
  }
}
