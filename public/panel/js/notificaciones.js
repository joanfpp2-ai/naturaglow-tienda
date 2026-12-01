verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let notificaciones = [];
let usuarios = [];
let idEditando = null;

const nombresTipo = {
  pedido: "Pedido",
  promocion: "Promoción",
  social: "Social",
};

async function cargarDatos() {
  try {
    const [respuestaNotificaciones, respuestaUsuarios] = await Promise.all([
      peticion("/notificaciones?limit=100&populate=true"),
      peticion("/usuarios?limit=100"),
    ]);
    notificaciones = respuestaNotificaciones.data;
    usuarios = respuestaUsuarios.data;
    mostrarNotificaciones();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarNotificaciones() {
  const texto = valor("buscar").toLowerCase();
  const leida = valor("filtroLeida");
  const tabla = document.getElementById("tabla");

  const lista = notificaciones.filter((notificacion) => {
    const nombre = notificacion.usuario_id ? notificacion.usuario_id.nombre.toLowerCase() : "";
    const coincideLeida =
      leida === "" || (leida === "si" && notificacion.leida) || (leida === "no" && !notificacion.leida);
    return nombre.includes(texto) && coincideLeida;
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(6, "No se encontraron notificaciones");
    return;
  }

  tabla.innerHTML = lista
    .map((notificacion) => {
      const botonLeida = notificacion.leida
        ? ""
        : `<button class="boton-chico" onclick="marcarLeida('${notificacion._id}')">Marcar leída</button>`;

      return `
        <tr>
          <td><strong>${nombreDe(notificacion.usuario_id)}</strong></td>
          <td>${nombresTipo[notificacion.tipo] || "—"}</td>
          <td>${limpiar(notificacion.texto)}</td>
          <td>${formatoFecha(notificacion.fecha)}</td>
          <td>${notificacion.leida ? etiqueta("Leída", "") : etiqueta("No leída", "amarillo")}</td>
          <td class="acciones">
            ${botonLeida}
            <button class="boton-chico" onclick="editarNotificacion('${notificacion._id}')">Editar</button>
            <button class="boton-chico peligro" onclick="eliminarNotificacion('${notificacion._id}')">Eliminar</button>
          </td>
        </tr>`;
    })
    .join("");
}

function nuevaNotificacion() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nueva notificación";
  llenarSelect("usuarioId", usuarios, (u) => u.nombre, "Selecciona...");
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarNotificacion(id) {
  const notificacion = notificaciones.find((n) => n._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar notificación";
  llenarSelect("usuarioId", usuarios, (u) => u.nombre, "Selecciona...");
  document.getElementById("usuarioId").value = idDe(notificacion.usuario_id);
  document.getElementById("tipo").value = notificacion.tipo || "";
  document.getElementById("texto").value = notificacion.texto;
  document.getElementById("leida").checked = notificacion.leida;

  mostrarErrorFormulario("");
  modal.showModal();
}

async function marcarLeida(id) {
  try {
    await peticion("/notificaciones/" + id, "PUT", { leida: true });
    mostrarAviso("Notificación marcada como leída");
    cargarDatos();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    usuario_id: valor("usuarioId"),
    tipo: valor("tipo"),
    texto: valor("texto"),
    leida: marcado("leida"),
  };

  try {
    if (idEditando) {
      await peticion("/notificaciones/" + idEditando, "PUT", datos);
    } else {
      await peticion("/notificaciones", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Notificación guardada");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarNotificacion(id) {
  const eliminado = await confirmarEliminar("/notificaciones/" + id, "¿Eliminar esta notificación?");
  if (eliminado) cargarDatos();
}

cargarDatos();
