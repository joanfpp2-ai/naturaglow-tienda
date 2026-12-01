// Reseñas (publicaciones) y comentarios: se usan en la ficha del producto y en la comunidad

async function cargarResenas(filtro = "") {
  const [publicaciones, comentarios] = await Promise.all([
    peticion(`/publicaciones?limit=100&populate=true${filtro}`),
    peticion("/comentarios?limit=100&populate=true"),
  ]);
  const porPublicacion = {};
  for (const c of comentarios.data) {
    const id = c.publicacion_id && (c.publicacion_id._id || c.publicacion_id);
    (porPublicacion[id] = porPublicacion[id] || []).push(c);
  }
  return publicaciones.data.map((p) => ({ ...p, comentarios: (porPublicacion[p._id] || []).reverse() }));
}

function htmlResena(p, conProducto = false) {
  const autor = p.usuario_id ? p.usuario_id.nombre : "Usuario eliminado";
  const producto = p.producto_id;
  const usuario = usuarioActual();
  const puedeComentar = usuario && usuario.rol === "cliente";

  return `
    <article class="resena">
      <div class="autor">
        <span class="avatar">${inicial(autor)}</span>
        <div><strong>${limpiar(autor)}</strong><div class="fecha">${fecha(p.fecha)}</div></div>
      </div>
      ${conProducto && producto ? `<a class="producto-resena" href="producto.html?id=${producto._id}"><img src="${imagenDe(producto)}" alt="">${limpiar(producto.nombre)}</a>` : ""}
      <p>${limpiar(p.texto)}</p>
      <span class="me-gusta">♥ ${p.me_gusta || 0} me gusta</span>
      <div class="comentarios">
        ${p.comentarios
          .map((c) => `<div class="comentario"><strong>${limpiar(c.usuario_id ? c.usuario_id.nombre : "Usuario")}:</strong> ${limpiar(c.texto)}</div>`)
          .join("")}
        ${
          puedeComentar
            ? `<form class="form-comentario" onsubmit="comentar(event, '${p._id}')">
                 <input name="texto" maxlength="300" placeholder="Escribe un comentario..." required>
                 <button class="boton secundario">Comentar</button>
               </form>`
            : ""
        }
      </div>
    </article>`;
}

async function comentar(evento, publicacionId) {
  evento.preventDefault();
  const texto = evento.target.texto.value.trim();
  if (!texto) return;
  try {
    await peticion("/comentarios", "POST", { publicacion_id: publicacionId, texto });
    mostrarAviso("Comentario publicado");
    if (typeof recargarResenas === "function") recargarResenas();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}
