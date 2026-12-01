// Perfil de un cliente: sus datos, seguidores, a quién sigue, reseñas y pedidos.
// perfil.html          -> mi perfil
// perfil.html?id=123   -> el perfil de otra persona

const idPerfil = valorDeLaUrl("id") || "yo";
let datosPerfil = null;

// Sin sesión no hay "mi perfil": se va al login
if (idPerfil === "yo" && !leerSesion()) {
  window.location.href = "login.html";
}

// ---------- Dibujar ----------

function mostrarCabeza() {
  const { usuario, perfil, es_mio, lo_sigo } = datosPerfil;
  const persona = { nombre: usuario.nombre, foto: perfil ? perfil.foto : "" };

  let boton = "";
  if (es_mio) {
    boton = '<button class="boton boton-verde" onclick="verFormulario(true)">Editar perfil</button>';
  } else if (leerSesion()) {
    boton = `<button class="boton ${lo_sigo ? "boton-borde" : "boton-verde"}" onclick="seguir()">
               ${lo_sigo ? "Dejar de seguir" : "Seguir"}
             </button>`;
  }

  let detalle = '<p class="tenue">Todavía no tiene perfil en la comunidad.</p>';
  if (perfil) {
    detalle = `
      <p class="tenue">${limpiar(perfil.usuario)}${perfil.tipo_piel ? " · Piel " + perfil.tipo_piel : ""}</p>
      <p>${limpiar(perfil.bio)}</p>`;
  }

  document.getElementById("cabezaPerfil").innerHTML = `
    ${htmlAvatar(persona, "avatar-grande")}
    <div>
      <h1>${limpiar(usuario.nombre)}</h1>
      ${detalle}
      <div class="perfil-numeros">
        <span><strong>${datosPerfil.seguidores.length}</strong> seguidores</span>
        <span><strong>${datosPerfil.siguiendo.length}</strong> siguiendo</span>
        <span><strong>${datosPerfil.publicaciones.length}</strong> reseñas</span>
      </div>
    </div>
    ${boton}`;
}

function mostrarPersonas(idLista, personas, mensajeVacio) {
  const lista = document.getElementById(idLista);
  if (personas.length === 0) {
    lista.innerHTML = `<li class="tenue">${mensajeVacio}</li>`;
    return;
  }
  lista.innerHTML = personas.map((p) => `<li>${htmlPersona(p)}</li>`).join("");
}

function mostrarPublicaciones() {
  const caja = document.getElementById("publicaciones");
  const publicaciones = datosPerfil.publicaciones;

  if (publicaciones.length === 0) {
    caja.innerHTML = '<p class="tenue">Todavía no ha escrito reseñas.</p>';
    return;
  }

  caja.innerHTML = publicaciones
    .map((pub) => `
      <div class="pedido">
        <a href="detalle.html?id=${pub.producto_id ? pub.producto_id._id : ""}" class="enlace-suave">
          ${pub.producto_id ? limpiar(pub.producto_id.nombre) : "Producto eliminado"}
        </a>
        <span class="tenue"> · ${formatoFecha(pub.fecha)} · ♥ ${pub.me_gusta}</span>
        <p>${limpiar(pub.texto)}</p>
      </div>`)
    .join("");
}

function mostrarPedidos() {
  const caja = document.getElementById("pedidos");
  const pedidos = datosPerfil.pedidos;

  if (pedidos.length === 0) {
    caja.innerHTML = '<p class="tenue">Todavía no has comprado nada.</p>';
    return;
  }

  caja.innerHTML = pedidos
    .map((pedido) => {
      const productos = pedido.items
        .map((item) => (item.producto_id ? item.producto_id.nombre : "Producto eliminado") + " x" + item.cantidad)
        .join(", ");
      return `
        <div class="pedido">
          <strong>${formatoSoles(pedido.total)}</strong>
          <span class="tenue"> · ${formatoFecha(pedido.fecha)}</span>
          <span class="estado">${limpiar(pedido.estado)}</span>
          ${pedido.codigo_promocion ? `<span class="tenue"> · ${limpiar(pedido.codigo_promocion)}: - ${formatoSoles(pedido.descuento || 0)}</span>` : ""}
          <p class="tenue">${limpiar(productos)}</p>
        </div>`;
    })
    .join("");
}

// ---------- Mis notificaciones ----------

// GET /api/tienda/notificaciones -> avisos de compra y de envío del cliente
async function mostrarNotificaciones() {
  const lista = document.getElementById("notificaciones");
  try {
    const notificaciones = await peticion("/tienda/notificaciones");
    if (notificaciones.length === 0) {
      lista.innerHTML = '<li class="tenue">No tienes notificaciones.</li>';
      return;
    }
    lista.innerHTML = notificaciones
      .map((n) => `
        <li class="${n.leida ? "" : "no-leida"}">
          <span>${limpiar(n.texto)}</span>
          <span class="tenue">${formatoFecha(n.fecha)}</span>
          ${n.leida ? "" : `<button class="boton-texto" onclick="marcarLeida('${n._id}')">Marcar como leída</button>`}
        </li>`)
      .join("");
  } catch (error) {
    lista.innerHTML = `<li class="tenue">${limpiar(error.message)}</li>`;
  }
}

// PUT /api/tienda/notificaciones/:id/leida
async function marcarLeida(id) {
  await peticion("/tienda/notificaciones/" + id + "/leida", "PUT");
  mostrarNotificaciones();
}

// ---------- Editar mi perfil ----------

function verFormulario(visible) {
  document.getElementById("formPerfil").className = visible ? "caja" : "caja oculto";
  if (!visible) return;

  const { usuario, perfil } = datosPerfil;
  document.getElementById("nombre").value = usuario.nombre;
  document.getElementById("telefono").value = usuario.telefono || "";
  document.getElementById("usuario").value = perfil ? perfil.usuario : "@";
  document.getElementById("tipoPiel").value = perfil && perfil.tipo_piel ? perfil.tipo_piel : "";
  document.getElementById("bio").value = perfil && perfil.bio ? perfil.bio : "";
  document.getElementById("foto").value = perfil && perfil.foto ? perfil.foto : "";
  document.getElementById("nombre").focus();
}

document.getElementById("formPerfil").addEventListener("submit", async (evento) => {
  evento.preventDefault();

  // El nombre de usuario siempre empieza con @ y va en minúsculas
  let usuario = document.getElementById("usuario").value.trim().toLowerCase();
  if (!usuario.startsWith("@")) usuario = "@" + usuario;

  const datos = {
    nombre: document.getElementById("nombre").value.trim(),
    telefono: document.getElementById("telefono").value.trim(),
    usuario: usuario,
    tipo_piel: document.getElementById("tipoPiel").value,
    bio: document.getElementById("bio").value.trim(),
    foto: document.getElementById("foto").value.trim(),
  };

  const aviso = document.getElementById("avisoPerfil");
  try {
    await peticion("/tienda/mi-perfil", "PUT", datos);

    // El nombre nuevo también se ve en la cabecera
    const sesion = leerSesion();
    sesion.usuario.nombre = datos.nombre;
    guardarSesion(sesion);
    crearCabecera();

    aviso.className = "aviso";
    verFormulario(false);
    avisar("Perfil guardado");
    cargarPerfil();
  } catch (error) {
    aviso.textContent = error.message;
    aviso.className = "aviso aviso-visible";
  }
});

// ---------- Seguir / dejar de seguir ----------

async function seguir() {
  try {
    const respuesta = await peticion("/tienda/seguir/" + datosPerfil.usuario._id, "POST");
    avisar(respuesta.siguiendo ? "Ahora sigues a " + datosPerfil.usuario.nombre : "Dejaste de seguirle");
    cargarPerfil();
  } catch (error) {
    avisar(error.message, "error");
  }
}

// ---------- Cargar todo ----------

async function cargarPerfil() {
  try {
    datosPerfil = await peticion("/tienda/perfiles/" + idPerfil);
    document.title = datosPerfil.usuario.nombre + " | NaturaGlow";

    mostrarCabeza();
    mostrarPersonas("seguidores", datosPerfil.seguidores, "Todavía no tiene seguidores");
    mostrarPersonas("siguiendo", datosPerfil.siguiendo, "Todavía no sigue a nadie");
    mostrarPublicaciones();

    if (datosPerfil.es_mio) {
      document.getElementById("cajaPedidos").className = "caja";
      mostrarPedidos();
      document.getElementById("cajaNotificaciones").className = "caja";
      mostrarNotificaciones();
    }
  } catch (error) {
    document.getElementById("cabezaPerfil").innerHTML = `<p>${error.message}</p>`;
  }
}

cargarPerfil();
