verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let perfiles = [];
let usuarios = [];
let idEditando = null;

async function cargarDatos() {
  try {
    const [respuestaPerfiles, respuestaUsuarios] = await Promise.all([
      peticion("/perfiles?limit=100&populate=true"),
      peticion("/usuarios?limit=100"),
    ]);
    perfiles = respuestaPerfiles.data;
    usuarios = respuestaUsuarios.data;
    mostrarPerfiles();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarPerfiles() {
  const texto = valor("buscar").toLowerCase();
  const piel = valor("filtroPiel");
  const tabla = document.getElementById("tabla");

  const lista = perfiles.filter((perfil) => {
    const nombre = perfil.usuario_id ? perfil.usuario_id.nombre.toLowerCase() : "";
    const coincideTexto = perfil.usuario.includes(texto) || nombre.includes(texto);
    return coincideTexto && (piel === "" || perfil.tipo_piel === piel);
  });

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(6, "No se encontraron perfiles");
    return;
  }

  tabla.innerHTML = lista
    .map((perfil) => `
      <tr>
        <td><strong>${limpiar(perfil.usuario)}</strong><br><span class="tenue">${nombreDe(perfil.usuario_id)}</span></td>
        <td class="tenue">${limpiar(recortar(perfil.bio, 50)) || "—"}</td>
        <td>${perfil.tipo_piel ? etiqueta(primeraMayuscula(perfil.tipo_piel), "verde") : "—"}</td>
        <td>${perfil.seguidores}</td>
        <td>${perfil.siguiendo}</td>
        <td class="acciones">
          <button class="boton-chico" onclick="editarPerfil('${perfil._id}')">Editar</button>
          <button class="boton-chico peligro" onclick="eliminarPerfil('${perfil._id}')">Eliminar</button>
        </td>
      </tr>`)
    .join("");
}

function nuevoPerfil() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nuevo perfil";

  // Cada usuario solo puede tener un perfil
  const conPerfil = perfiles.map((perfil) => idDe(perfil.usuario_id));
  const sinPerfil = usuarios.filter((usuario) => !conPerfil.includes(usuario._id));

  if (sinPerfil.length === 0) {
    mostrarAviso("Todos los usuarios ya tienen un perfil", "error");
    return;
  }

  llenarSelect("usuarioId", sinPerfil, (u) => u.nombre, "Selecciona...");
  document.getElementById("usuarioId").disabled = false;
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarPerfil(id) {
  const perfil = perfiles.find((p) => p._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar perfil";

  const select = document.getElementById("usuarioId");
  select.innerHTML = `<option value="">${nombreDe(perfil.usuario_id)}</option>`;
  select.disabled = true;

  document.getElementById("usuario").value = perfil.usuario;
  document.getElementById("tipoPiel").value = perfil.tipo_piel || "";
  document.getElementById("foto").value = perfil.foto || "";
  document.getElementById("bio").value = perfil.bio || "";
  document.getElementById("seguidores").value = perfil.seguidores;
  document.getElementById("siguiendo").value = perfil.siguiendo;

  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const datos = {
    usuario: valor("usuario"),
    tipo_piel: valor("tipoPiel"),
    foto: valor("foto"),
    bio: valor("bio"),
    seguidores: numero("seguidores") || 0,
    siguiendo: numero("siguiendo") || 0,
  };

  try {
    if (idEditando) {
      await peticion("/perfiles/" + idEditando, "PUT", datos);
    } else {
      datos.usuario_id = valor("usuarioId");
      await peticion("/perfiles", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Perfil guardado");
    cargarDatos();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarPerfil(id) {
  const perfil = perfiles.find((p) => p._id === id);
  const eliminado = await confirmarEliminar("/perfiles/" + id, `¿Eliminar el perfil ${perfil.usuario}?`);
  if (eliminado) cargarDatos();
}

cargarDatos();
