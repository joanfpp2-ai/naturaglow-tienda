verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let repartidores = [];
let idEditando = null;

async function cargarRepartidores() {
  try {
    const respuesta = await peticion("/repartidores?limit=100");
    repartidores = respuesta.data;
    mostrarRepartidores();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarRepartidores() {
  const texto = valor("buscar").toLowerCase();
  const tabla = document.getElementById("tabla");

  const lista = repartidores.filter((repartidor) => {
    const nombre = repartidor.nombre.toLowerCase();
    const zona = (repartidor.zona || "").toLowerCase();
    return nombre.includes(texto) || zona.includes(texto);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(6, "No se encontraron repartidores");
    return;
  }

  tabla.innerHTML = lista
    .map((repartidor) => `
      <tr>
        <td><strong>${limpiar(repartidor.nombre)}</strong></td>
        <td>${limpiar(repartidor.telefono)}</td>
        <td>${primeraMayuscula(repartidor.vehiculo) || "—"}</td>
        <td>${limpiar(repartidor.zona) || "—"}</td>
        <td>${repartidor.activo ? etiqueta("Disponible", "verde") : etiqueta("No disponible", "")}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarRepartidor('${repartidor._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarRepartidor('${repartidor._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

function nuevoRepartidor() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo repartidor";
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarRepartidor(id) {
  const repartidor = repartidores.find((r) => r._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar repartidor";
  document.getElementById("nombre").value = repartidor.nombre;
  document.getElementById("telefono").value = repartidor.telefono;
  document.getElementById("vehiculo").value = repartidor.vehiculo || "";
  document.getElementById("zona").value = repartidor.zona || "";
  document.getElementById("activo").checked = repartidor.activo;

  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    nombre: valor("nombre"),
    telefono: valor("telefono"),
    vehiculo: valor("vehiculo"),
    zona: valor("zona"),
    activo: marcado("activo"),
  };

  try {
    if (idEditando) {
      await peticion("/repartidores/" + idEditando, "PUT", datos);
    } else {
      await peticion("/repartidores", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Repartidor guardado");
    cargarRepartidores();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarRepartidor(id) {
  const repartidor = repartidores.find((r) => r._id === id);
  const eliminado = await confirmarEliminar("/repartidores/" + id, `¿Eliminar a ${repartidor.nombre}?`);
  if (eliminado) cargarRepartidores();
}

cargarRepartidores();
