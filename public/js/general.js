// Funciones que usan el panel de administración y la tienda

const API = "/api";

// ---------- Sesión ----------
// Se guarda en el navegador así: { token, usuario: { _id, nombre, email, rol } }

function leerSesion() {
  const texto = localStorage.getItem("sesion");
  return texto ? JSON.parse(texto) : null;
}

function guardarSesion(sesion) {
  localStorage.setItem("sesion", JSON.stringify(sesion));
}

function cerrarSesion() {
  localStorage.removeItem("sesion");
  window.location.href = "login.html";
}

// ---------- Conexión con la API ----------

async function peticion(ruta, metodo = "GET", datos = null) {
  const opciones = { method: metodo, headers: {} };

  const sesion = leerSesion();
  if (sesion) {
    opciones.headers["Authorization"] = "Bearer " + sesion.token;
  }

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

  // La sesión venció o no existe: hay que volver a entrar
  if (respuesta.status === 401) {
    cerrarSesion();
    throw new Error("Tu sesión terminó, vuelve a iniciar sesión");
  }

  const json = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(mensajeDeError(json));
  }

  return json;
}

// Nombres legibles para los campos únicos (los que no se pueden repetir)
const nombresCampos = {
  email: "correo",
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
