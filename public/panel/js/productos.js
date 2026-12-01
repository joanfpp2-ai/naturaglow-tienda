verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let productos = [];
let idEditando = null;

async function cargarProductos() {
  try {
    const respuesta = await peticion("/productos?limit=100");
    productos = respuesta.data;
    mostrarProductos();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarProductos() {
  const texto = valor("buscar").toLowerCase();
  const categoria = valor("filtroCategoria");
  const tabla = document.getElementById("tabla");

  const lista = productos.filter((producto) => {
    const coincideNombre = producto.nombre.toLowerCase().includes(texto);
    const coincideCategoria = categoria === "" || producto.categoria === categoria;
    return coincideNombre && coincideCategoria;
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(8, "No se encontraron productos");
    return;
  }

  tabla.innerHTML = lista
    .map((producto) => `
      <tr>
        <td><img class="miniatura" src="${rutaImagen(producto.imagen)}" alt=""></td>
        <td><strong>${limpiar(producto.nombre)}</strong></td>
        <td>${limpiar(producto.categoria)}</td>
        <td>${formatoSoles(producto.precio)}</td>
        <td>${primeraMayuscula(producto.envase) || "—"}</td>
        <td>${producto.organico ? etiqueta("Sí", "verde") : etiqueta("No", "")}</td>
        <td class="tenue">${limpiar((producto.ingredientes || []).join(", ")) || "—"}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarProducto('${producto._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarProducto('${producto._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

// Las rutas de la base son relativas a la tienda (img/...); el panel está un nivel más abajo
function rutaImagen(imagen) {
  if (!imagen) return "../img/icono.svg";
  return /^https?:\/\//.test(imagen) ? limpiar(imagen) : "../" + limpiar(imagen);
}

// Solo se carga la vista previa cuando la ruta ya parece completa
function mostrarVistaImagen() {
  const imagen = valor("imagen");
  const completa = /^https?:\/\//.test(imagen) || /\.(svg|png|jpe?g|webp|gif)$/i.test(imagen);
  document.getElementById("vistaImagen").src = rutaImagen(completa ? imagen : "");
}

function nuevoProducto() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo producto";
  mostrarVistaImagen();
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarProducto(id) {
  const producto = productos.find((p) => p._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar producto";
  document.getElementById("nombre").value = producto.nombre;
  document.getElementById("categoria").value = producto.categoria;
  document.getElementById("precio").value = producto.precio;
  document.getElementById("envase").value = producto.envase || "";
  document.getElementById("organico").checked = producto.organico;
  document.getElementById("imagen").value = producto.imagen || "";
  mostrarVistaImagen();
  document.getElementById("ingredientes").value = (producto.ingredientes || []).join(", ");

  mostrarErrorFormulario("");
  modal.showModal();
}

// "aloe vera, glicerina" -> ["aloe vera", "glicerina"] sin repetidos
function leerIngredientes() {
  const lista = valor("ingredientes")
    .split(",")
    .map((ingrediente) => ingrediente.trim())
    .filter((ingrediente) => ingrediente !== "");
  return lista.length > 0 ? [...new Set(lista)] : "";
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    nombre: valor("nombre"),
    categoria: valor("categoria"),
    precio: numero("precio"),
    envase: valor("envase"),
    organico: marcado("organico"),
    imagen: valor("imagen"),
    ingredientes: leerIngredientes(),
  };

  try {
    if (idEditando) {
      await peticion("/productos/" + idEditando, "PUT", datos);
    } else {
      await peticion("/productos", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Producto guardado");
    cargarProductos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarProducto(id) {
  const producto = productos.find((p) => p._id === id);
  const eliminado = await confirmarEliminar("/productos/" + id, `¿Eliminar el producto "${producto.nombre}"?`);
  if (eliminado) cargarProductos();
}

cargarProductos();
