// Detalle de un producto: foto, precio, reseñas, comentarios y me gusta
// Se abre así: detalle.html?id=<_id del producto>

const idProducto = valorDeLaUrl("id");
let productoActual = null;

// ---------- Ficha del producto ----------

function mostrarFicha(producto) {
  const disponible = producto.stock > 0;

  document.getElementById("ficha").innerHTML = `
    <div class="ficha-imagen">${htmlImagen(producto.imagen, producto.nombre)}</div>
    <div class="ficha-datos">
      <span class="etiqueta-oscura">${limpiar(producto.categoria)}</span>
      <h1>${limpiar(producto.nombre)}</h1>
      <div class="ficha-precio">${formatoSoles(producto.precio)}</div>

      <ul class="ficha-lista">
        <li>Ingredientes: ${limpiar((producto.ingredientes || []).join(", ")) || "—"}</li>
        <li>Envase: ${limpiar(producto.envase || "—")}</li>
        ${producto.organico ? "<li>100% orgánico certificado</li>" : ""}
        <li>Libre de crueldad animal</li>
      </ul>

      <div class="cantidad">
        <span>Cantidad</span>
        <button onclick="cambiarCantidad(-1)">-</button>
        <input type="text" id="cantidad" value="1" readonly>
        <button onclick="cambiarCantidad(1)">+</button>
      </div>

      <button class="boton boton-verde boton-ancho" onclick="anadir()" ${disponible ? "" : "disabled"}>
        ${disponible ? "Añadir al carrito" : "Agotado"}
      </button>
      <p class="tenue ficha-stock">Quedan ${producto.stock} unidades en almacén.</p>
    </div>`;
}

function cambiarCantidad(cambio) {
  const caja = document.getElementById("cantidad");
  const nueva = Number(caja.value) + cambio;
  if (nueva >= 1 && nueva <= productoActual.stock) {
    caja.value = nueva;
  }
}

function anadir() {
  const cantidad = Number(document.getElementById("cantidad").value);
  agregarAlCarrito(productoActual, cantidad);
  avisar(cantidad + " x " + productoActual.nombre + " añadido al carrito");
}

// ---------- Reseñas y comentarios ----------

function htmlBotonMeGusta(tipo, id, total, activo) {
  const clase = activo ? "boton-me-gusta me-gusta-activo" : "boton-me-gusta";
  return `<button class="${clase}" onclick="darMeGusta('${tipo}', '${id}')">♥ ${total} me gusta</button>`;
}

function htmlComentario(comentario) {
  return `
    <div class="comentario">
      ${htmlPersona(comentario.autor, "· " + formatoFecha(comentario.fecha))}
      <p>${limpiar(comentario.texto)}</p>
      ${htmlBotonMeGusta("comentario", comentario._id, comentario.me_gusta, comentario.yo_di_me_gusta)}
    </div>`;
}

function htmlResena(resena) {
  return `
    <article class="resena">
      ${htmlPersona(resena.autor, "· " + formatoFecha(resena.fecha))}
      <p class="resena-texto">${limpiar(resena.texto)}</p>
      ${htmlBotonMeGusta("publicacion", resena._id, resena.me_gusta, resena.yo_di_me_gusta)}

      <div class="comentarios">
        ${resena.comentarios.map(htmlComentario).join("")}
        <form class="form-comentario" onsubmit="comentar(event, '${resena._id}')">
          <input type="text" maxlength="300" placeholder="Escribe un comentario..." required>
          <button type="submit" class="boton boton-verde boton-chico">Comentar</button>
        </form>
      </div>
    </article>`;
}

function mostrarResenas(resenas) {
  const caja = document.getElementById("listaResenas");
  if (resenas.length === 0) {
    caja.innerHTML = '<p class="tenue">Todavía nadie opina sobre este producto. ¡Sé el primero!</p>';
    return;
  }
  caja.innerHTML = resenas.map(htmlResena).join("");
}

// tipo = "publicacion" o "comentario"
async function darMeGusta(tipo, id) {
  if (!necesitaSesion()) return;
  try {
    const datos = tipo === "comentario" ? { comentario_id: id } : { publicacion_id: id };
    await peticion("/tienda/me-gusta", "POST", datos);
    recargarResenas();
  } catch (error) {
    avisar(error.message, "error");
  }
}

async function comentar(evento, idPublicacion) {
  evento.preventDefault();
  if (!necesitaSesion()) return;

  const caja = evento.target.querySelector("input");
  try {
    await peticion("/tienda/comentarios", "POST", { publicacion_id: idPublicacion, texto: caja.value.trim() });
    avisar("Comentario publicado");
    recargarResenas();
  } catch (error) {
    avisar(error.message, "error");
  }
}

document.getElementById("formResena").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!necesitaSesion()) return;

  const caja = document.getElementById("textoResena");
  try {
    await peticion("/tienda/publicaciones", "POST", { producto_id: idProducto, texto: caja.value.trim() });
    caja.value = "";
    avisar("Gracias por tu reseña");
    recargarResenas();
  } catch (error) {
    avisar(error.message, "error");
  }
});

// ---------- Cargar todo ----------

// Después de comentar o dar me gusta solo se vuelven a dibujar las reseñas
async function recargarResenas() {
  const producto = await peticion("/tienda/productos/" + idProducto);
  mostrarResenas(producto.resenas);
}

async function cargarProducto() {
  try {
    productoActual = await peticion("/tienda/productos/" + idProducto);
    document.title = productoActual.nombre + " | NaturaGlow";
    mostrarFicha(productoActual);
    mostrarResenas(productoActual.resenas);
  } catch (error) {
    document.getElementById("ficha").innerHTML =
      `<p>${error.message}. <a href="catalogo.html" class="enlace-suave">Volver a la tienda</a></p>`;
  }
}

cargarProducto();
