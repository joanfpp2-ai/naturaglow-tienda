verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let metodos = [];
let usuarios = [];
let idEditando = null;

async function cargarDatos() {
  try {
    const [respuestaMetodos, respuestaUsuarios] = await Promise.all([
      peticion("/metodos-pago?limit=100&populate=true"),
      peticion("/usuarios?limit=100"),
    ]);
    metodos = respuestaMetodos.data;
    usuarios = respuestaUsuarios.data;
    mostrarMetodos();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function detalleMetodo(metodo) {
  if (metodo.tipo === "tarjeta") {
    return limpiar(metodo.marca) + " •••• " + limpiar(metodo.ultimos_digitos);
  }
  return limpiar(metodo.numero);
}

function mostrarMetodos() {
  const texto = valor("buscar").toLowerCase();
  const tipo = valor("filtroTipo");
  const tabla = document.getElementById("tabla");

  const lista = metodos.filter((metodo) => {
    const nombre = metodo.usuario_id ? metodo.usuario_id.nombre.toLowerCase() : "";
    return nombre.includes(texto) && (tipo === "" || metodo.tipo === tipo);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(5, "No se encontraron métodos de pago");
    return;
  }

  tabla.innerHTML = lista
    .map((metodo) => `
      <tr>
        <td><strong>${nombreDe(metodo.usuario_id)}</strong></td>
        <td>${primeraMayuscula(metodo.tipo)}</td>
        <td>${detalleMetodo(metodo)}</td>
        <td>${metodo.predeterminado ? etiqueta("Sí", "verde") : "—"}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarMetodo('${metodo._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarMetodo('${metodo._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

// Una tarjeta pide marca y dígitos; Yape y Plin piden el celular
function mostrarCamposTipo() {
  const esTarjeta = valor("tipo") === "tarjeta";

  for (const campo of document.querySelectorAll(".campo-tarjeta")) {
    campo.hidden = !esTarjeta;
  }
  for (const campo of document.querySelectorAll(".campo-celular")) {
    campo.hidden = esTarjeta;
  }

  document.getElementById("marca").required = esTarjeta;
  document.getElementById("digitos").required = esTarjeta;
  document.getElementById("numero").required = !esTarjeta;
}

function nuevoMetodo() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo método de pago";

  llenarSelect("usuarioId", usuarios, (u) => u.nombre, "Selecciona...");
  document.getElementById("usuarioId").disabled = false;

  mostrarCamposTipo();
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarMetodo(id) {
  const metodo = metodos.find((m) => m._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar método de pago";

  // El método siempre pertenece al mismo cliente
  const select = document.getElementById("usuarioId");
  select.innerHTML = `<option value="">${nombreDe(metodo.usuario_id)}</option>`;
  select.disabled = true;

  document.getElementById("tipo").value = metodo.tipo;
  document.getElementById("marca").value = metodo.marca || "";
  document.getElementById("digitos").value = metodo.ultimos_digitos || "";
  document.getElementById("numero").value = metodo.numero || "";
  document.getElementById("predeterminado").checked = metodo.predeterminado;

  mostrarCamposTipo();
  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const tipo = valor("tipo");
  const datos = { tipo: tipo, predeterminado: marcado("predeterminado") };

  // Los campos que no corresponden al tipo se envían vacíos para que se borren
  if (tipo === "tarjeta") {
    datos.marca = valor("marca");
    datos.ultimos_digitos = valor("digitos");
    datos.numero = "";
  } else {
    datos.numero = valor("numero");
    datos.marca = "";
    datos.ultimos_digitos = "";
  }

  try {
    if (idEditando) {
      await peticion("/metodos-pago/" + idEditando, "PUT", datos);
    } else {
      datos.usuario_id = valor("usuarioId");
      await peticion("/metodos-pago", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Método de pago guardado");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarMetodo(id) {
  const eliminado = await confirmarEliminar("/metodos-pago/" + id, "¿Eliminar este método de pago?");
  if (eliminado) cargarDatos();
}

cargarDatos();
