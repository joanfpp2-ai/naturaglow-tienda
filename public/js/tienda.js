// Funciones que comparten todas las páginas de la tienda

const API = "/api";

// ---------- Sesión ----------
// Se guarda al iniciar sesión: { token, usuario: { _id, nombre, email, rol } }

function obtenerSesion() {
  try {
    return JSON.parse(localStorage.getItem("ng_sesion")) || null;
  } catch {
    return null;
  }
}

function guardarSesion(sesion) {
  localStorage.setItem("ng_sesion", JSON.stringify(sesion));
}

function cerrarSesion() {
  localStorage.removeItem("ng_sesion");
  window.location.href = "index.html";
}

function usuarioActual() {
  const sesion = obtenerSesion();
  return sesion ? sesion.usuario : null;
}

// Si la página necesita un cliente con sesión, lo manda a ingresar y luego lo regresa
function exigirCliente(volver) {
  const usuario = usuarioActual();
  if (!usuario) {
    window.location.href = "login.html?volver=" + encodeURIComponent(volver);
    return false;
  }
  if (usuario.rol !== "cliente") {
    window.location.href = "panel/index.html";
    return false;
  }
  return true;
}

// ---------- Conexión con la API ----------

async function peticion(ruta, metodo = "GET", datos = null) {
  const opciones = { method: metodo, headers: {} };
  const sesion = obtenerSesion();
  if (sesion) opciones.headers.Authorization = "Bearer " + sesion.token;
  if (datos) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(datos);
  }

  let respuesta;
  try {
    respuesta = await fetch(API + ruta, opciones);
  } catch {
    throw new Error("No se pudo conectar con la tienda. Intenta de nuevo.");
  }

  const json = await respuesta.json().catch(() => ({}));

  if (respuesta.status === 401 && sesion) {
    localStorage.removeItem("ng_sesion");
    throw new Error("Tu sesión venció. Vuelve a iniciar sesión.");
  }
  if (!respuesta.ok) throw new Error(mensajeDeError(json));
  return json;
}

function mensajeDeError(json) {
  if (json.errores) return Object.values(json.errores).join(". ");
  if (json.campos) {
    const nombres = { email: "correo", usuario: "nombre de usuario" };
    return "Ya existe una cuenta con ese " + Object.keys(json.campos).map((c) => nombres[c] || c).join(" y ");
  }
  return json.error || "Ocurrió un error inesperado";
}

// ---------- Carrito (se guarda en el navegador) ----------
// [{ id, cantidad }]

function leerCarrito() {
  try {
    return JSON.parse(localStorage.getItem("ng_carrito")) || [];
  } catch {
    return [];
  }
}

function guardarCarrito(carrito) {
  localStorage.setItem("ng_carrito", JSON.stringify(carrito));
  actualizarContador();
}

function agregarAlCarrito(id, cantidad = 1, maximo = 99) {
  const carrito = leerCarrito();
  const linea = carrito.find((l) => l.id === id);
  const actual = linea ? linea.cantidad : 0;
  const nueva = Math.min(actual + cantidad, maximo);
  if (nueva <= actual) {
    mostrarAviso("Ya tienes en el carrito todas las unidades disponibles", "error");
    return;
  }
  if (linea) linea.cantidad = nueva;
  else carrito.push({ id, cantidad: nueva });
  guardarCarrito(carrito);
  mostrarAviso("Producto agregado al carrito");
}

function unidadesEnCarrito() {
  return leerCarrito().reduce((s, l) => s + l.cantidad, 0);
}

function actualizarContador() {
  const contador = document.getElementById("contadorCarrito");
  if (contador) contador.textContent = unidadesEnCarrito();
}

// ---------- Catálogo ----------

// Productos con su stock total (suma de los almacenes)
async function cargarCatalogo() {
  const [productos, inventario] = await Promise.all([
    peticion("/productos?limit=100"),
    peticion("/inventario?limit=100"),
  ]);
  const stock = {};
  for (const fila of inventario.data) {
    const id = fila.producto_id._id || fila.producto_id;
    stock[id] = (stock[id] || 0) + fila.stock;
  }
  return productos.data.map((p) => ({ ...p, stock: stock[p._id] || 0 }));
}

function imagenDe(producto) {
  return producto && producto.imagen ? limpiar(producto.imagen) : "img/icono.svg";
}

function insigniaStock(stock) {
  if (stock === 0) return '<span class="insignia agotado">Agotado</span>';
  if (stock <= 5) return `<span class="insignia pocas">Quedan ${stock}</span>`;
  return "";
}

// ---------- Encabezado y pie ----------

function crearEncabezado(activa = "") {
  const usuario = usuarioActual();
  const enlace = (href, texto, clave) => `<a href="${href}" class="${activa === clave ? "activo" : ""}">${texto}</a>`;

  let derecha = "";
  if (!usuario) {
    derecha = '<a href="login.html">Ingresar</a><a href="registro.html">Crear cuenta</a>';
  } else {
    const primerNombre = limpiar(usuario.nombre.split(" ")[0]);
    derecha = `<span class="saludo">Hola, ${primerNombre}</span>`;
    if (usuario.rol !== "cliente") derecha += '<a href="panel/index.html">Panel</a>';
    derecha += '<button class="enlace-claro" onclick="cerrarSesion()">Salir</button>';
  }

  const esCliente = !usuario || usuario.rol === "cliente";
  document.getElementById("cabecera").innerHTML = `
    <div class="contenedor">
      <a href="index.html" class="marca"><img src="img/icono.svg" alt="">Natura<span>Glow</span></a>
      <nav class="navegacion">
        ${enlace("index.html", "Tienda", "tienda")}
        ${enlace("comunidad.html", "Comunidad", "comunidad")}
        ${usuario && usuario.rol === "cliente" ? enlace("mis-pedidos.html", "Mis pedidos", "pedidos") : ""}
      </nav>
      <div class="acciones-cabecera">
        ${derecha}
        ${esCliente ? '<a href="carrito.html" class="boton-carrito">Carrito <span class="contador" id="contadorCarrito">0</span></a>' : ""}
      </div>
    </div>`;
  actualizarContador();

  const pie = document.getElementById("pie");
  if (pie) {
    pie.innerHTML = `
      <div class="contenedor">
        <span>NaturaGlow · Cosmética natural hecha en Perú</span>
        <span>Envío gratis desde S/ 150 · Pagos con tarjeta, Yape o Plin</span>
      </div>`;
  }
}

// ---------- Utilidades ----------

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
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (aviso.className = "aviso"), tipo === "error" ? 5000 : 2500);
}

function mostrarAlerta(id, mensaje, tipo = "error") {
  const caja = document.getElementById(id);
  caja.textContent = mensaje;
  caja.className = "alerta " + tipo;
  caja.hidden = !mensaje;
}

function limpiar(texto) {
  if (texto === undefined || texto === null) return "";
  return String(texto).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function soles(n) {
  return "S/ " + Number(n || 0).toFixed(2);
}

function fecha(valor) {
  return valor ? new Date(valor).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }) : "";
}

function inicial(nombre) {
  return limpiar((nombre || "?").trim().charAt(0).toUpperCase());
}

function valor(id) {
  return document.getElementById(id).value.trim();
}

function parametro(nombre) {
  return new URLSearchParams(window.location.search).get(nombre);
}

const ENVIO = 10;
const ENVIO_GRATIS_DESDE = 150;
