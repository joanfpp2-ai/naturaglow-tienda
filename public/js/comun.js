// Funciones del panel de administración (usa también js/general.js)

// ---------- Sesión ----------

// Entran el admin de tienda y el administrador de sistema. Un cliente se va a la tienda.
function esAdministrador(rol) {
  return rol === "admin" || rol === "sistema";
}

// Páginas que solo ve el administrador de sistema (el admin de tienda no las tiene en su menú)
const PAGINAS_DE_SISTEMA = ["usuarios.html", "perfiles.html", "metodos-pago.html", "notificaciones.html", "publicaciones.html", "comentarios.html"];

function verificarSesion() {
  const sesion = leerSesion();
  if (!sesion) {
    window.location.href = "login.html";
    return;
  }
  if (!esAdministrador(sesion.usuario.rol)) {
    window.location.href = "tienda.html";
    return;
  }
  const pagina = window.location.pathname.split("/").pop();
  if (sesion.usuario.rol === "admin" && PAGINAS_DE_SISTEMA.includes(pagina)) {
    window.location.href = "index.html";
  }
}

// ---------- Menú lateral ----------

const secciones = [
  {
    titulo: "Tienda",
    paginas: [
      ["productos.html", "Productos"],
      ["inventario.html", "Inventario"],
      ["pedidos.html", "Pedidos"],
      ["promociones.html", "Promociones"],
      ["repartidores.html", "Repartidores"],
    ],
  },
  {
    titulo: "Clientes",
    paginas: [
      ["usuarios.html", "Usuarios"],
      ["perfiles.html", "Perfiles"],
      ["metodos-pago.html", "Métodos de pago"],
      ["notificaciones.html", "Notificaciones"],
    ],
  },
  {
    titulo: "Comunidad",
    paginas: [
      ["publicaciones.html", "Publicaciones"],
      ["comentarios.html", "Comentarios"],
    ],
  },
];

function crearMenu() {
  const paginaActual = window.location.pathname.split("/").pop() || "index.html";

  let html = '<a href="index.html" class="logo">Natura<span>Glow</span></a>';
  html += "<nav>";
  html += `<a href="index.html" class="${paginaActual === "index.html" ? "activo" : ""}">Inicio</a>`;

  const sesion = leerSesion();
  const rol = sesion ? sesion.usuario.rol : "";

  for (const seccion of secciones) {
    // El admin de tienda solo ve la sección Tienda
    const paginas = seccion.paginas.filter(([archivo]) => rol === "sistema" || !PAGINAS_DE_SISTEMA.includes(archivo));
    if (paginas.length === 0) continue;

    html += `<p class="menu-titulo">${seccion.titulo}</p>`;
    for (const [archivo, nombre] of paginas) {
      const clase = archivo === paginaActual ? "activo" : "";
      html += `<a href="${archivo}" class="${clase}">${nombre}</a>`;
    }
  }

  html += "</nav>";

  if (sesion) {
    const nombreRol = rol === "sistema" ? "Administrador de sistema" : "Administrador de tienda";
    html += `<p class="menu-usuario">${limpiar(sesion.usuario.nombre)}<span>${nombreRol}</span></p>`;
  }
  html += '<a href="tienda.html" class="ver-tienda">Ver la tienda</a>';
  html += '<button class="salir" onclick="cerrarSesion()">Cerrar sesión</button>';

  document.getElementById("menu").innerHTML = html;
}

// ---------- Mensajes ----------

let temporizadorAviso;

function mostrarAviso(mensaje, tipo = "exito") {
  let aviso = document.getElementById("aviso");
  if (!aviso) {
    aviso = document.createElement("div");
    aviso.id = "aviso";
    document.body.appendChild(aviso);
  }

  aviso.textContent = mensaje;
  aviso.className = "aviso visible " + (tipo === "error" ? "error" : "");

  // Los errores se muestran más tiempo para alcanzar a leerlos
  const duracion = tipo === "error" ? 6000 : 3500;

  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => {
    aviso.className = "aviso";
  }, duracion);
}

// Muestra un error dentro del formulario (los avisos quedan detrás de la ventana modal)
function mostrarErrorFormulario(mensaje, id = "errorFormulario") {
  const caja = document.getElementById(id);
  caja.textContent = mensaje;
  caja.hidden = !mensaje;
}

// ---------- Formato de datos ----------

// Convierte una fecha de la API al formato que usa <input type="date">
function fechaParaInput(fecha) {
  return fecha ? fecha.slice(0, 10) : "";
}

function fechaDeHoy() {
  return new Date().toISOString().slice(0, 10);
}

function recortar(texto, largo = 60) {
  if (!texto) return "";
  return texto.length > largo ? texto.slice(0, largo) + "..." : texto;
}

function primeraMayuscula(texto) {
  if (!texto) return "";
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Si el registro relacionado fue eliminado, la API devuelve null
function nombreDe(objeto, campo = "nombre") {
  return objeto ? limpiar(objeto[campo]) : '<span class="tenue">Eliminado</span>';
}

// Devuelve el _id tanto si viene como texto o como objeto (con ?populate=true)
function idDe(valor) {
  if (!valor) return "";
  return valor._id || valor;
}

function etiqueta(texto, color) {
  return `<span class="etiqueta ${color}">${texto}</span>`;
}

const coloresEstado = {
  pendiente: "amarillo",
  pagado: "azul",
  enviado: "azul",
  entregado: "verde",
  cancelado: "rojo",
};

function etiquetaEstado(estado) {
  return etiqueta(primeraMayuscula(estado), coloresEstado[estado]);
}

function filaVacia(columnas, mensaje) {
  return `<tr><td colspan="${columnas}" class="vacio">${mensaje}</td></tr>`;
}

// ---------- Formularios ----------

function valor(id) {
  return document.getElementById(id).value.trim();
}

// Para campos numéricos: devuelve "" si está vacío
function numero(id) {
  const texto = valor(id);
  return texto === "" ? "" : Number(texto);
}

function marcado(id) {
  return document.getElementById(id).checked;
}

// Al crear no se envían los campos vacíos
function quitarVacios(datos) {
  const resultado = {};
  for (const campo in datos) {
    if (datos[campo] !== "" && datos[campo] !== null) {
      resultado[campo] = datos[campo];
    }
  }
  return resultado;
}

function llenarSelect(id, lista, textoOpcion, textoVacio) {
  let html = "";
  if (textoVacio !== undefined) {
    html += `<option value="">${textoVacio}</option>`;
  }
  for (const item of lista) {
    html += `<option value="${item._id}">${limpiar(textoOpcion(item))}</option>`;
  }
  document.getElementById(id).innerHTML = html;
}

async function confirmarEliminar(ruta, mensaje) {
  if (!confirm(mensaje)) return false;
  try {
    await peticion(ruta, "DELETE");
    mostrarAviso("Registro eliminado");
    return true;
  } catch (error) {
    mostrarAviso(error.message, "error");
    return false;
  }
}
