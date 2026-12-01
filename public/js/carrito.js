// Carrito: cambiar cantidades, ver el total y pagar.
// El pedido se guarda en la colección "pedidos" (el precio lo calcula el servidor).

const ENVIO = 12;
let promocion = null; // el código aplicado: { codigo, tipo, descuento, categoria, monto_minimo }

// ---------- Líneas del carrito ----------

function cambiarLinea(id, cambio) {
  const lista = leerCarrito();
  const linea = lista.find((item) => item._id === id);
  linea.cantidad = linea.cantidad + cambio;

  if (linea.cantidad < 1) {
    quitarLinea(id);
    return;
  }
  guardarCarrito(lista);
  mostrarCarrito();
}

function quitarLinea(id) {
  guardarCarrito(leerCarrito().filter((item) => item._id !== id));
  mostrarCarrito();
}

function mostrarCarrito() {
  const lista = leerCarrito();

  if (lista.length === 0) {
    document.getElementById("zonaCarrito").innerHTML = `
      <div class="vacio">
        <span class="etiqueta-oscura">Tu carrito</span>
        <h2>Todavía no has elegido nada.</h2>
        <p>Los productos te esperan en la tienda.</p>
        <a href="catalogo.html" class="boton boton-verde">Ver la colección</a>
      </div>`;
    return;
  }

  let subtotal = 0;
  let html = "";
  for (const item of lista) {
    const importe = item.precio * item.cantidad;
    subtotal = subtotal + importe;
    html += `
      <div class="carrito-linea">
        <div class="carrito-miniatura">${htmlImagen(item.imagen, item.nombre)}</div>
        <div class="carrito-info">
          <h3>${limpiar(item.nombre)}</h3>
          <p class="tenue">${formatoSoles(item.precio)} por unidad</p>
          <button class="carrito-quitar" onclick="quitarLinea('${item._id}')">Quitar</button>
        </div>
        <div class="cantidad">
          <button onclick="cambiarLinea('${item._id}', -1)">-</button>
          <input type="text" value="${item.cantidad}" readonly>
          <button onclick="cambiarLinea('${item._id}', 1)">+</button>
        </div>
        <div class="carrito-subtotal">${formatoSoles(importe)}</div>
      </div>`;
  }

  document.getElementById("lineas").innerHTML = html;
  document.getElementById("tituloCarrito").textContent = totalUnidades() + " artículos";
  // El descuento aquí es solo una vista previa: el total real lo calcula el servidor al pagar
  const { descuento, envio } = calcularDescuento(lista, subtotal);

  document.getElementById("subtotal").textContent = formatoSoles(subtotal);
  document.getElementById("envio").textContent = envio === 0 ? "Gratis" : formatoSoles(envio);
  document.getElementById("lineaDescuento").className = descuento > 0 ? "resumen-linea" : "resumen-linea oculto";
  document.getElementById("textoDescuento").textContent = promocion ? "Descuento " + promocion.codigo : "Descuento";
  document.getElementById("descuento").textContent = "- " + formatoSoles(descuento);
  document.getElementById("total").textContent = formatoSoles(subtotal - descuento + envio);
}

// ---------- Código de descuento ----------

// Mismas reglas que usa el servidor (tienda.controller.js -> aplicarPromocion)
function calcularDescuento(lista, subtotal) {
  if (!promocion) return { descuento: 0, envio: ENVIO };
  if (promocion.monto_minimo && subtotal < promocion.monto_minimo) return { descuento: 0, envio: ENVIO };
  if (promocion.tipo === "envio") return { descuento: 0, envio: 0 };

  let base = 0;
  for (const item of lista) {
    if (!promocion.categoria || item.categoria === promocion.categoria) {
      base = base + item.precio * item.cantidad;
    }
  }
  return { descuento: Math.round(base * promocion.descuento) / 100, envio: ENVIO };
}

// GET /api/tienda/promociones/:codigo -> revisa que el código exista y esté vigente
async function aplicarCodigo() {
  const codigo = document.getElementById("codigo").value.trim().toUpperCase();
  const mensaje = document.getElementById("mensajeCodigo");
  if (!codigo) {
    promocion = null;
    mensaje.textContent = "";
    mostrarCarrito();
    return;
  }
  try {
    promocion = await peticion("/tienda/promociones/" + encodeURIComponent(codigo));
    mensaje.textContent = "Código aplicado: " + (promocion.descripcion || promocion.codigo);
    if (promocion.monto_minimo) mensaje.textContent += ` (desde ${formatoSoles(promocion.monto_minimo)})`;
  } catch (error) {
    promocion = null;
    mensaje.textContent = error.message;
  }
  mostrarCarrito();
}

// ---------- Pago ----------

// Muestra el campo del celular (Yape/Plin) o los de la tarjeta
function cambiarTipoPago() {
  const esTarjeta = document.getElementById("tipoPago").value === "tarjeta";
  document.getElementById("campoCelular").className = esTarjeta ? "campo oculto" : "campo";
  document.getElementById("camposTarjeta").className = esTarjeta ? "campo-doble" : "campo-doble oculto";
}

function mostrarAvisoPago(texto) {
  const aviso = document.getElementById("avisoPago");
  aviso.textContent = texto;
  aviso.className = texto ? "aviso aviso-visible" : "aviso";
}

function leerPago() {
  const tipo = document.getElementById("tipoPago").value;
  if (tipo === "tarjeta") {
    return {
      tipo: tipo,
      marca: document.getElementById("marca").value,
      ultimos_digitos: document.getElementById("ultimos").value.trim(),
    };
  }
  return { tipo: tipo, numero: document.getElementById("celular").value.trim() };
}

async function pagar(evento) {
  evento.preventDefault();
  if (!necesitaSesion()) return;

  const pago = leerPago();
  if (pago.tipo === "tarjeta" && !/^[0-9]{4}$/.test(pago.ultimos_digitos)) {
    mostrarAvisoPago("Escribe los últimos 4 dígitos de la tarjeta");
    return;
  }
  if (pago.tipo !== "tarjeta" && !/^9[0-9]{8}$/.test(pago.numero)) {
    mostrarAvisoPago("Escribe un celular de 9 dígitos que empiece con 9");
    return;
  }

  const datos = {
    items: leerCarrito().map((item) => ({ producto_id: item._id, cantidad: item.cantidad })),
    direccion: document.getElementById("direccion").value.trim(),
    pago: pago,
    codigo_promocion: promocion ? promocion.codigo : undefined,
  };

  const boton = evento.target.querySelector("button[type=submit]");
  boton.disabled = true;
  mostrarAvisoPago("");

  try {
    const pedido = await peticion("/tienda/pedidos", "POST", datos);
    guardarCarrito([]);
    document.getElementById("zonaCarrito").innerHTML = `
      <div class="vacio">
        <span class="etiqueta-oscura">Pedido confirmado</span>
        <h2>¡Gracias por tu compra!</h2>
        <p>Pagaste ${formatoSoles(pedido.total)}. Puedes ver el estado de tu pedido en tu perfil.</p>
        <a href="perfil.html" class="boton boton-verde">Ver mis pedidos</a>
      </div>`;
  } catch (error) {
    mostrarAvisoPago(error.message);
    boton.disabled = false;
  }
}

document.getElementById("formPago").addEventListener("submit", pagar);
mostrarCarrito();
