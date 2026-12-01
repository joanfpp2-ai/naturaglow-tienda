verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let usuarios = [];
let idEditando = null;

async function cargarUsuarios() {
  try {
    const respuesta = await peticion("/usuarios?limit=100");
    usuarios = respuesta.data;
    mostrarUsuarios();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarUsuarios() {
  const texto = valor("buscar").toLowerCase();
  const rol = valor("filtroRol");
  const tabla = document.getElementById("tabla");

  const lista = usuarios.filter((usuario) => {
    const coincideTexto =
      usuario.nombre.toLowerCase().includes(texto) || usuario.email.toLowerCase().includes(texto);
    return coincideTexto && (rol === "" || usuario.rol === rol);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(6, "No se encontraron usuarios");
    return;
  }

  tabla.innerHTML = lista
    .map((usuario) => `
      <tr>
        <td><strong>${limpiar(usuario.nombre)}</strong><br><span class="tenue">${limpiar(usuario.email)}</span></td>
        <td>${limpiar(usuario.telefono) || "—"}</td>
        <td>${{ admin: etiqueta("Admin de tienda", "azul"), sistema: etiqueta("Administrador de sistema", "verde") }[usuario.rol] || etiqueta("Cliente", "")}</td>
        <td>${usuario.activo ? etiqueta("Activo", "verde") : etiqueta("Inactivo", "rojo")}</td>
        <td>${formatoFecha(usuario.fecha_registro)}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarUsuario('${usuario._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarUsuario('${usuario._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

function nuevoUsuario() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo usuario";
  document.getElementById("etiquetaPassword").textContent = "Contraseña";
  document.getElementById("ayudaPassword").textContent = "Mínimo 6 caracteres.";
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarUsuario(id) {
  const usuario = usuarios.find((u) => u._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar usuario";
  document.getElementById("nombre").value = usuario.nombre;
  document.getElementById("email").value = usuario.email;
  document.getElementById("telefono").value = usuario.telefono || "";
  document.getElementById("rol").value = usuario.rol;
  document.getElementById("activo").checked = usuario.activo;
  document.getElementById("password").value = "";
  document.getElementById("etiquetaPassword").textContent = "Nueva contraseña";
  document.getElementById("ayudaPassword").textContent = "Déjalo vacío para mantener la contraseña actual.";

  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    nombre: valor("nombre"),
    email: valor("email"),
    telefono: valor("telefono"),
    rol: valor("rol"),
    activo: marcado("activo"),
  };

  // La contraseña solo se envía si se escribió una
  const password = document.getElementById("password").value;
  if (password !== "") {
    datos.password = password;
  }

  try {
    if (idEditando) {
      await peticion("/usuarios/" + idEditando, "PUT", datos);
    } else {
      await peticion("/usuarios", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Usuario guardado");
    cargarUsuarios();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarUsuario(id) {
  const usuario = usuarios.find((u) => u._id === id);
  const eliminado = await confirmarEliminar("/usuarios/" + id, `¿Eliminar a ${usuario.nombre}?`);
  if (eliminado) cargarUsuarios();
}

cargarUsuarios();
