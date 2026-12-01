verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let publicaciones = [];
let usuarios = [];
let productos = [];
let idEditando = null;

async function cargarDatos() {
  try {
    const [respuestaPublicaciones, respuestaUsuarios, respuestaProductos] = await Promise.all([
      peticion("/publicaciones?limit=100&populate=true"),
      peticion("/usuarios?limit=100"),
      peticion("/productos?limit=100"),
    ]);
    publicaciones = respuestaPublicaciones.data;
    usuarios = respuestaUsuarios.data;
    productos = respuestaProductos.data;

    // Se conserva el filtro elegido al recargar la lista
    const filtroActual = valor("filtroProducto");
    llenarSelect("filtroProducto", productos, (p) => p.nombre, "Todos los productos");
    document.getElementById("filtroProducto").value = filtroActual;

    mostrarPublicaciones();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarPublicaciones() {
  const texto = valor("buscar").toLowerCase();
  const producto = valor("filtroProducto");
  const tabla = document.getElementById("tabla");

  const lista = publicaciones.filter((publicacion) => {
    const coincideTexto = publicacion.texto.toLowerCase().includes(texto);
    return coincideTexto && (producto === "" || idDe(publicacion.producto_id) === producto);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(6, "No se encontraron publicaciones");
    return;
  }

  tabla.innerHTML = lista
    .map((publicacion) => `
      <tr>
        <td><strong>${nombreDe(publicacion.usuario_id)}</strong></td>
        <td>${nombreDe(publicacion.producto_id)}</td>
        <td class="tenue">${limpiar(recortar(publicacion.texto, 70))}</td>
        <td>${publicacion.me_gusta}</td>
        <td>${formatoFecha(publicacion.fecha)}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarPublicacion('${publicacion._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarPublicacion('${publicacion._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

function prepararSelects() {
  llenarSelect("usuarioId", usuarios, (u) => u.nombre, "Selecciona...");
  llenarSelect("productoId", productos, (p) => p.nombre, "Selecciona...");
}

function nuevaPublicacion() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nueva publicación";
  prepararSelects();
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarPublicacion(id) {
  const publicacion = publicaciones.find((p) => p._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar publicación";
  prepararSelects();
  document.getElementById("usuarioId").value = idDe(publicacion.usuario_id);
  document.getElementById("productoId").value = idDe(publicacion.producto_id);
  document.getElementById("texto").value = publicacion.texto;
  document.getElementById("imagen").value = publicacion.imagen || "";
  document.getElementById("meGusta").value = publicacion.me_gusta;

  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    usuario_id: valor("usuarioId"),
    producto_id: valor("productoId"),
    texto: valor("texto"),
    imagen: valor("imagen"),
    me_gusta: numero("meGusta") || 0,
  };

  try {
    if (idEditando) {
      await peticion("/publicaciones/" + idEditando, "PUT", datos);
    } else {
      await peticion("/publicaciones", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Publicación guardada");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarPublicacion(id) {
  const eliminado = await confirmarEliminar("/publicaciones/" + id, "¿Eliminar esta publicación?");
  if (eliminado) cargarDatos();
}

cargarDatos();
