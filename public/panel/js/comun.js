// Funciones que usan todas las páginas

const API = "/api";

// ---------- Sesión ----------

// La sesión la crea la página de ingreso de la tienda (../login.html)
function obtenerSesion() {
  try {
    return JSON.parse(localStorage.getItem("ng_sesion")) || null;
  } catch {
    return null;
  }
}

function rolActual() {
  const sesion = obtenerSesion();
  return sesion ? sesion.usuario.rol : null;
}

// Páginas que solo ve el administrador de sistema
const PAGINAS_SISTEMA = ["usuarios.html", "perfiles.html", "metodos-pago.html", "notificaciones.html", "publicaciones.html", "comentarios.html"];

function verificarSesion() {
  const rol = rolActual();
  if (rol !== "admin" && rol !== "sistema") {
    window.location.href = "../login.html?volver=panel";
    return;
  }
  const pagina = window.location.pathname.split("/").pop();
  if (rol === "admin" && PAGINAS_SISTEMA.includes(pagina)) {
    window.location.href = "index.html";
  }
}

function cerrarSesion() {
  localStorage.removeItem("ng_sesion");
  window.location.href = "../index.html";
}

// ---------- Conexión con la API ----------

async function peticion(ruta, metodo = "GET", datos = null) {
  const opciones = {
    method: metodo,
    headers: { Authorization: "Bearer " + (obtenerSesion() || {}).token },
  };

  if (datos) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(datos);
  }

  let respuesta;
  try {
    respuesta = await fetch(API + ruta, opciones);
  } catch (error) {
    throw new Error("No se pudo conectar con el servidor");
  }

  if (respuesta.status === 401) {
    cerrarSesion();
    throw new Error("Tu sesión venció, vuelve a iniciar sesión");
  }

  const json = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(json));
  }

  return json;
}

// Nombres legibles para los campos únicos (los que no se pueden repetir)
const nombresCampos = {
  email: "email",
  codigo: "código",
  usuario: "nombre de usuario",
  usuario_id: "usuario",
  producto_id: "producto",
  almacen: "almacén",
};

function mensajeDeError(json) {
  if (json.errores) {
    return Object.values(json.errores).join(". ");
  }
  if (json.campos) {
    const campos = Object.keys(json.campos).map((campo) => nombresCampos[campo] || campo);
    return "Ya existe un registro con el mismo " + campos.join(" y ");
  }
  return json.error || "Ocurrió un error inesperado";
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

  // El admin de la tienda solo ve la sección Tienda; el administrador de sistema ve todo
  const rol = rolActual();
  for (const seccion of secciones) {
    const paginas = seccion.paginas.filter(([archivo]) => rol === "sistema" || !PAGINAS_SISTEMA.includes(archivo));
    if (paginas.length === 0) continue;
    html += `<p class="menu-titulo">${seccion.titulo}</p>`;
    for (const [archivo, nombre] of paginas) {
      const clase = archivo === paginaActual ? "activo" : "";
      html += `<a href="${archivo}" class="${clase}">${nombre}</a>`;
    }
  }
  html += '<p class="menu-titulo">Tienda online</p><a href="../index.html">Ver la tienda</a>';

  html += "</nav>";
  const sesion = obtenerSesion();
  const nombreRol = rol === "sistema" ? "Administrador de sistema" : "Administrador de tienda";
  html += `<p class="menu-usuario">${limpiar(sesion.usuario.nombre)}<span>${nombreRol}</span></p>`;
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

// Evita que un texto con etiquetas HTML rompa la página
function limpiar(texto) {
  if (texto === undefined || texto === null) return "";
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatoSoles(numero) {
  return "S/ " + Number(numero || 0).toFixed(2);
}

// Las fechas se guardan en UTC, así se muestran igual que en la base de datos
function formatoFecha(fecha) {
  if (!fecha) return "—";
  return new Date(fecha).toLocaleDateString("es-PE", { timeZone: "UTC" });
}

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
