crearEncabezado("tienda");

const id = parametro("id");
let producto = null;

async function iniciar() {
  try {
    const catalogo = await cargarCatalogo();
    producto = catalogo.find((p) => p._id === id);
    if (!producto) throw new Error("Este producto ya no está disponible.");
    document.title = producto.nombre + " | NaturaGlow";
    mostrarDetalle();
  } catch (error) {
    document.getElementById("detalle").innerHTML = `<p class="vacio">${limpiar(error.message)}</p>`;
    return;
  }
  mostrarFormularioResena();
  recargarResenas();
}

function mostrarDetalle() {
  const p = producto;
  const envase = p.envase ? p.envase.charAt(0).toUpperCase() + p.envase.slice(1) : "—";
  const disponible = p.stock === 0 ? "Agotado" : p.stock <= 5 ? `Quedan ${p.stock} unidades` : `${p.stock} unidades disponibles`;

  document.getElementById("detalle").innerHTML = `
    <div class="foto-grande"><img src="${imagenDe(p)}" alt="${limpiar(p.nombre)}"></div>
    <div>
      <span class="producto"><span class="categoria">${limpiar(p.categoria)}</span></span>
      <h1>${limpiar(p.nombre)}</h1>
      <div class="precio">${soles(p.precio)}</div>
      <ul class="lista-datos">
        <li><strong>Ingredientes</strong><span>${limpiar((p.ingredientes || []).join(", ")) || "—"}</span></li>
        <li><strong>Envase</strong><span>${limpiar(envase)}</span></li>
        <li><strong>Orgánico</strong><span>${p.organico ? "Sí, ingredientes de origen natural" : "No"}</span></li>
        <li><strong>Disponibilidad</strong><span>${disponible}</span></li>
      </ul>
      <div class="compra">
        <div class="cantidad">
          <button type="button" onclick="cambiarCantidad(-1)">−</button>
          <input id="cantidad" type="number" min="1" max="${p.stock}" value="1">
          <button type="button" onclick="cambiarCantidad(1)">+</button>
        </div>
        <button class="boton grande" ${p.stock === 0 ? "disabled" : ""} onclick="agregar()">Agregar al carrito</button>
      </div>
      <p class="nota">Envío de S/ ${ENVIO} a todo Lima, gratis desde S/ ${ENVIO_GRATIS_DESDE}.</p>
    </div>`;
}

function cambiarCantidad(delta) {
  const campo = document.getElementById("cantidad");
  campo.value = Math.max(1, Math.min(producto.stock, Number(campo.value || 1) + delta));
}

function agregar() {
  const cantidad = Math.max(1, Number(valor("cantidad")) || 1);
  agregarAlCarrito(producto._id, cantidad, producto.stock);
}

// Solo los clientes con sesión pueden publicar una reseña
function mostrarFormularioResena() {
  const usuario = usuarioActual();
  const caja = document.getElementById("formResena");
  if (!usuario) {
    caja.innerHTML = '<p class="nota"><a href="login.html">Inicia sesión</a> para contar cómo te fue con este producto.</p>';
    return;
  }
  if (usuario.rol !== "cliente") return;
  caja.innerHTML = `
    <form class="tarjeta" style="margin-bottom:20px" onsubmit="publicarResena(event)">
      <div class="campo">
        <label for="textoResena">Tu reseña</label>
        <textarea id="textoResena" rows="3" maxlength="500" required placeholder="¿Qué te pareció? ¿Para qué tipo de piel lo recomiendas?"></textarea>
      </div>
      <button class="boton">Publicar reseña</button>
    </form>`;
}

async function publicarResena(evento) {
  evento.preventDefault();
  try {
    await peticion("/publicaciones", "POST", { producto_id: producto._id, texto: valor("textoResena") });
    document.getElementById("textoResena").value = "";
    mostrarAviso("¡Gracias por tu reseña!");
    recargarResenas();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

async function recargarResenas() {
  const caja = document.getElementById("resenas");
  try {
    const resenas = await cargarResenas("&producto_id=" + producto._id);
    caja.innerHTML = resenas.length
      ? resenas.map((r) => htmlResena(r)).join("")
      : '<p class="vacio">Todavía no hay reseñas de este producto. ¡Sé el primero!</p>';
  } catch (error) {
    caja.innerHTML = `<p class="vacio">${limpiar(error.message)}</p>`;
  }
}

iniciar();
