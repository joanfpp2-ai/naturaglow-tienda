verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let inventario = [];
let productos = [];
let idEditando = null;

async function cargarDatos() {
  try {
    const [respuestaInventario, respuestaProductos] = await Promise.all([
      peticion("/inventario?limit=100&populate=true"),
      peticion("/productos?limit=100"),
    ]);
    inventario = respuestaInventario.data;
    productos = respuestaProductos.data;

    llenarSelect("producto", productos, (p) => p.nombre, "Selecciona...");
    mostrarInventario();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function stockBajo(item) {
  return item.stock_minimo !== undefined && item.stock <= item.stock_minimo;
}

function mostrarInventario() {
  const texto = valor("buscar").toLowerCase();
  const almacen = valor("filtroAlmacen");
  const tabla = document.getElementById("tabla");

  const lista = inventario.filter((item) => {
    const nombre = item.producto_id ? item.producto_id.nombre.toLowerCase() : "";
    return nombre.includes(texto) && (almacen === "" || item.almacen === almacen);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(7, "No se encontraron registros");
    return;
  }

  tabla.innerHTML = lista
    .map((item) => `
      <tr>
        <td><strong>${nombreDe(item.producto_id)}</strong></td>
        <td>${item.almacen}</td>
        <td>${item.stock}</td>
        <td>${item.stock_minimo ?? "—"}</td>
        <td>${stockBajo(item) ? etiqueta("Stock bajo", "rojo") : etiqueta("Normal", "verde")}</td>
        <td>${formatoFecha(item.ultima_reposicion)}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarRegistro('${item._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarRegistro('${item._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

function nuevoRegistro() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo registro";
  document.getElementById("producto").disabled = false;
  document.getElementById("almacen").disabled = false;
  document.getElementById("ayudaEdicion").hidden = true;
  document.getElementById("reposicion").value = fechaDeHoy();
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarRegistro(id) {
  const item = inventario.find((i) => i._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar stock";
  document.getElementById("producto").value = idDe(item.producto_id);
  document.getElementById("almacen").value = item.almacen;
  document.getElementById("stock").value = item.stock;
  document.getElementById("stockMinimo").value = item.stock_minimo ?? "";
  document.getElementById("reposicion").value = fechaParaInput(item.ultima_reposicion);

  // El producto y el almacén identifican el registro, por eso no se editan
  document.getElementById("producto").disabled = true;
  document.getElementById("almacen").disabled = true;
  document.getElementById("ayudaEdicion").hidden = false;

  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    stock: numero("stock"),
    stock_minimo: numero("stockMinimo"),
    ultima_reposicion: valor("reposicion"),
  };

  try {
    if (idEditando) {
      await peticion("/inventario/" + idEditando, "PUT", datos);
    } else {
      datos.producto_id = valor("producto");
      datos.almacen = valor("almacen");
      await peticion("/inventario", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Inventario guardado");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarRegistro(id) {
  const eliminado = await confirmarEliminar("/inventario/" + id, "¿Eliminar este registro de inventario?");
  if (eliminado) cargarDatos();
}

cargarDatos();
