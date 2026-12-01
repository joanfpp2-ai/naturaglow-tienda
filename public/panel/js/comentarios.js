verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let comentarios = [];
let publicaciones = [];
let usuarios = [];
let idEditando = null;

async function cargarDatos() {
  try {
    const [respuestaComentarios, respuestaPublicaciones, respuestaUsuarios] = await Promise.all([
      peticion("/comentarios?limit=100&populate=true"),
      peticion("/publicaciones?limit=100"),
      peticion("/usuarios?limit=100"),
    ]);
    comentarios = respuestaComentarios.data;
    publicaciones = respuestaPublicaciones.data;
    usuarios = respuestaUsuarios.data;

    const filtroActual = valor("filtroPublicacion");
    llenarSelect("filtroPublicacion", publicaciones, (p) => recortar(p.texto, 40), "Todas las publicaciones");
    document.getElementById("filtroPublicacion").value = filtroActual;

    mostrarComentarios();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarComentarios() {
  const texto = valor("buscar").toLowerCase();
  const publicacion = valor("filtroPublicacion");
  const tabla = document.getElementById("tabla");

  const lista = comentarios.filter((comentario) => {
    const coincideTexto = comentario.texto.toLowerCase().includes(texto);
    return coincideTexto && (publicacion === "" || idDe(comentario.publicacion_id) === publicacion);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(5, "No se encontraron comentarios");
    return;
  }

  tabla.innerHTML = lista
    .map((comentario) => {
      const enPublicacion = comentario.publicacion_id
        ? limpiar(recortar(comentario.publicacion_id.texto, 45))
        : '<span class="tenue">Eliminada</span>';

      return `
        <tr>
          <td><strong>${nombreDe(comentario.usuario_id)}</strong></td>
          <td>${limpiar(comentario.texto)}</td>
          <td class="tenue">${enPublicacion}</td>
          <td>${formatoFecha(comentario.fecha)}</td>
          <td class="acciones">
            <button class="boton-chico" onclick="editarComentario('${comentario._id}')">Editar</button>
            <button class="boton-chico peligro" onclick="eliminarComentario('${comentario._id}')">Eliminar</button>
          </td>
        </tr>`;
    })
    .join("");
}

function prepararSelects() {
  llenarSelect("publicacionId", publicaciones, (p) => recortar(p.texto, 60), "Selecciona...");
  llenarSelect("usuarioId", usuarios, (u) => u.nombre, "Selecciona...");
}

function nuevoComentario() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo comentario";
  prepararSelects();

  // Si hay una publicación filtrada, se elige por defecto
  document.getElementById("publicacionId").value = valor("filtroPublicacion");

  mostrarErrorFormulario("");
  modal.showModal();
}

function editarComentario(id) {
  const comentario = comentarios.find((c) => c._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar comentario";
  prepararSelects();
  document.getElementById("publicacionId").value = idDe(comentario.publicacion_id);
  document.getElementById("usuarioId").value = idDe(comentario.usuario_id);
  document.getElementById("texto").value = comentario.texto;

  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    publicacion_id: valor("publicacionId"),
    usuario_id: valor("usuarioId"),
    texto: valor("texto"),
  };

  try {
    if (idEditando) {
      await peticion("/comentarios/" + idEditando, "PUT", datos);
    } else {
      await peticion("/comentarios", "POST", datos);
    }
    modal.close();
    mostrarAviso("Comentario guardado");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarComentario(id) {
  const eliminado = await confirmarEliminar("/comentarios/" + id, "¿Eliminar este comentario?");
  if (eliminado) cargarDatos();
}

cargarDatos();
