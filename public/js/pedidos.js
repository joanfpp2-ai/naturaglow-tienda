verificarSesion();
crearMenu();

const modalNuevo = document.getElementById("modalNuevo");
const modalEditar = document.getElementById("modalEditar");

let pedidos = [];
let clientes = [];
let productos = [];
let metodosPago = [];
let repartidores = [];
let idEditando = null;

async function cargarDatos() {
  try {
    const [rPedidos, rClientes, rProductos, rMetodos, rRepartidores] = await Promise.all([
      peticion("/pedidos?limit=100&populate=true"),
      peticion("/usuarios?rol=cliente&limit=100"),
      peticion("/productos?limit=100"),
      peticion("/metodos-pago?limit=100"),
      peticion("/repartidores?limit=100"),
    ]);
    pedidos = rPedidos.data;
    clientes = rClientes.data;
    productos = rProductos.data;
    metodosPago = rMetodos.data;
    repartidores = rRepartidores.data;

    mostrarPedidos();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarPedidos() {
  const texto = valor("buscar").toLowerCase();
  const estado = valor("filtroEstado");
  const tabla = document.getElementById("tabla");

  const lista = pedidos.filter((pedido) => {
    const cliente = pedido.usuario_id ? pedido.usuario_id.nombre.toLowerCase() : "";
    return cliente.includes(texto) && (estado === "" || pedido.estado === estado);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(7, "No se encontraron pedidos");
    return;
  }

  tabla.innerHTML = lista
    .map((pedido) => {
      const unidades = pedido.items.reduce((suma, item) => suma + item.cantidad, 0);
      const repartidor = pedido.repartidor_id
        ? limpiar(pedido.repartidor_id.nombre)
        : '<span class="tenue">Sin asignar</span>';

      return `
        <tr>
          <td><strong>${nombreDe(pedido.usuario_id)}</strong><br><span class="tenue">${limpiar(pedido.direccion)}</span></td>
          <td>${formatoFecha(pedido.fecha)}</td>
          <td>${unidades} ${unidades === 1 ? "unidad" : "unidades"}</td>
          <td>${formatoSoles(pedido.total)}</td>
          <td>${repartidor}</td>
          <td>${etiquetaEstado(pedido.estado)}</td>
          <td class="acciones">
            <button class="boton-chico" onclick="editarPedido('${pedido._id}')">Ver</button>
            <button class="boton-chico peligro" onclick="eliminarPedido('${pedido._id}')">Eliminar</button>
          </td>
        </tr>`;
    })
    .join("");
}

// ---------- Crear pedido ----------

function nuevoPedido() {
  document.getElementById("formNuevo").reset();
  document.getElementById("items").innerHTML = "";

  const activos = clientes.filter((cliente) => cliente.activo !== false);
  llenarSelect("cliente", activos, (c) => c.nombre + " (" + c.email + ")", "Selecciona un cliente...");
  cargarMetodosDelCliente();

  agregarFila();
  calcularTotal();
  mostrarErrorFormulario("", "errorNuevo");
  modalNuevo.showModal();
}

function cargarMetodosDelCliente() {
  const clienteId = valor("cliente");
  const select = document.getElementById("metodoPago");

  if (clienteId === "") {
    select.innerHTML = '<option value="">Primero elige un cliente</option>';
    return;
  }

  const metodos = metodosPago.filter((metodo) => metodo.usuario_id === clienteId);
  if (metodos.length === 0) {
    select.innerHTML = '<option value="">Este cliente no tiene métodos de pago</option>';
    return;
  }

  llenarSelect("metodoPago", metodos, textoMetodo);
  const predeterminado = metodos.find((metodo) => metodo.predeterminado);
  if (predeterminado) select.value = predeterminado._id;
}

function textoMetodo(metodo) {
  if (metodo.tipo === "tarjeta") {
    return metodo.marca + " terminada en " + metodo.ultimos_digitos;
  }
  return primeraMayuscula(metodo.tipo) + " " + metodo.numero;
}

function agregarFila() {
  const fila = document.createElement("div");
  fila.className = "fila-item";

  let opciones = '<option value="">Selecciona un producto...</option>';
  for (const producto of productos) {
    opciones += `<option value="${producto._id}">${limpiar(producto.nombre)} - ${formatoSoles(producto.precio)}</option>`;
  }

  fila.innerHTML = `
    <select class="item-producto" required>${opciones}</select>
    <input type="number" class="item-cantidad" min="1" max="99" step="1" value="1" required>
    <button type="button" class="boton-chico peligro">Quitar</button>`;

  fila.querySelector(".item-producto").addEventListener("change", calcularTotal);
  fila.querySelector(".item-cantidad").addEventListener("input", calcularTotal);
  fila.querySelector("button").addEventListener("click", () => {
    fila.remove();
    calcularTotal();
  });

  document.getElementById("items").appendChild(fila);
}

function leerItems() {
  const items = [];
  for (const fila of document.querySelectorAll(".fila-item")) {
    const producto = productos.find((p) => p._id === fila.querySelector(".item-producto").value);
    const cantidad = Number(fila.querySelector(".item-cantidad").value);
    if (producto && cantidad > 0) {
      items.push({ producto_id: producto._id, cantidad: cantidad, precio_unitario: producto.precio });
    }
  }
  return items;
}

function redondear(numero) {
  return Math.round(numero * 100) / 100;
}

function calcularTotal() {
  let subtotal = 0;
  for (const item of leerItems()) {
    subtotal += item.cantidad * item.precio_unitario;
  }
  const envio = Number(valor("envio")) || 0;

  document.getElementById("subtotal").textContent = formatoSoles(subtotal);
  document.getElementById("costoEnvio").textContent = formatoSoles(envio);
  document.getElementById("total").textContent = formatoSoles(subtotal + envio);

  return { subtotal: redondear(subtotal), envio: redondear(envio), total: redondear(subtotal + envio) };
}

document.getElementById("formNuevo").addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const items = leerItems();
  if (items.length === 0) {
    mostrarErrorFormulario("Agrega al menos un producto al pedido", "errorNuevo");
    return;
  }

  const montos = calcularTotal();
  const datos = {
    usuario_id: valor("cliente"),
    metodo_pago_id: valor("metodoPago"),
    direccion: valor("direccion"),
    items: items,
    subtotal: montos.subtotal,
    envio: montos.envio,
    total: montos.total,
    estado: "pendiente",
  };

  try {
    await peticion("/pedidos", "POST", datos);
    modalNuevo.close();
    mostrarAviso("Pedido creado");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message, "errorNuevo");
  }
});

// ---------- Ver y actualizar pedido ----------

function editarPedido(id) {
  const pedido = pedidos.find((p) => p._id === id);
  idEditando = id;

  let metodo = "Método de pago eliminado";
  if (pedido.metodo_pago_id) metodo = textoMetodo(pedido.metodo_pago_id);

  document.getElementById("datosPedido").innerHTML =
    `${nombreDe(pedido.usuario_id)} · ${formatoFecha(pedido.fecha)} · ${limpiar(metodo)}`;

  let detalle = "";
  for (const item of pedido.items) {
    detalle += `
      <li>
        <span>${item.cantidad} x ${nombreDe(item.producto_id)}</span>
        <span>${formatoSoles(item.cantidad * item.precio_unitario)}</span>
      </li>`;
  }
  detalle += `<li><span>Envío</span><span>${formatoSoles(pedido.envio)}</span></li>`;
  detalle += `<li><strong>Total</strong><strong>${formatoSoles(pedido.total)}</strong></li>`;
  document.getElementById("detalleItems").innerHTML = detalle;

  // Repartidores activos y, si ya tenía uno inactivo, también ese
  const repartidorActual = idDe(pedido.repartidor_id);
  const disponibles = repartidores.filter((r) => r.activo !== false || r._id === repartidorActual);
  llenarSelect("repartidor", disponibles, (r) => r.nombre + " - " + (r.zona || "sin zona"), "Sin asignar");

  document.getElementById("estado").value = pedido.estado;
  document.getElementById("repartidor").value = repartidorActual;
  document.getElementById("fechaPago").value = fechaParaInput(pedido.fecha_pago);
  document.getElementById("direccionEditar").value = pedido.direccion;

  mostrarErrorFormulario("", "errorEditar");
  modalEditar.showModal();
}

// Al marcar como pagado se completa la fecha de pago con la de hoy
function revisarFechaPago() {
  const campoFecha = document.getElementById("fechaPago");
  if (valor("estado") === "pagado" && campoFecha.value === "") {
    campoFecha.value = fechaDeHoy();
  }
}

document.getElementById("formEditar").addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const estado = valor("estado");
  const repartidor = valor("repartidor");

  if ((estado === "enviado" || estado === "entregado") && repartidor === "") {
    mostrarErrorFormulario("Para marcarlo como " + estado + " primero asigna un repartidor", "errorEditar");
    return;
  }

  const datos = {
    estado: estado,
    repartidor_id: repartidor === "" ? null : repartidor,
    fecha_pago: valor("fechaPago"),
    direccion: valor("direccionEditar"),
  };

  try {
    await peticion("/pedidos/" + idEditando, "PUT", datos);
    modalEditar.close();
    mostrarAviso("Pedido actualizado");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message, "errorEditar");
  }
});

async function eliminarPedido(id) {
  const eliminado = await confirmarEliminar("/pedidos/" + id, "¿Eliminar este pedido? Esta acción no se puede deshacer.");
  if (eliminado) cargarDatos();
}

cargarDatos();
