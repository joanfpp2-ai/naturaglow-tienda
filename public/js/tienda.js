// Funciones que usan todas las páginas de la tienda (usa también js/general.js)

let PRODUCTOS = []; // los productos cargados en la página, para el botón "Añadir al carrito"

// ---------- Cabecera y pie ----------

const enlacesMenu = [
  ["tienda.html", "Inicio"],
  ["catalogo.html", "Tienda"],
  ["tienda.html#historia", "Nosotras"],
];

function crearCabecera() {
  const paginaActual = window.location.pathname.split("/").pop();
  const sesion = leerSesion();

  let menu = "";
  for (const [archivo, texto] of enlacesMenu) {
    const clase = archivo === paginaActual ? "activo" : "";
    menu += `<a href="${archivo}" class="${clase}">${texto}</a>`;
  }

  let derecha = "";
  if (sesion) {
    if (sesion.usuario.rol === "admin" || sesion.usuario.rol === "sistema") {
      derecha += '<a href="index.html">Panel</a>';
    }
    derecha += `<a href="perfil.html">${limpiar(sesion.usuario.nombre.split(" ")[0])}</a>`;
    derecha += '<a href="#" onclick="cerrarSesion()">Salir</a>';
  } else {
    derecha += '<a href="login.html">Entrar</a>';
  }
  derecha += '<a href="carrito.html">Carrito <span class="contador" id="contador">0</span></a>';

  document.getElementById("cabecera").innerHTML = `
    <div class="contenedor cabecera-fila">
      <a href="tienda.html" class="marca">NaturaGlow</a>
      <nav class="menu">${menu}</nav>
      <div class="menu-derecha">${derecha}</div>
    </div>`;

  pintarContador();

  // Al bajar la página, la cabecera se achica y le sale sombra
  window.addEventListener("scroll", () => {
    const cabecera = document.getElementById("cabecera");
    cabecera.className = window.scrollY > 40 ? "cabecera cabecera-fija" : "cabecera";
  });
}

function crearPie() {
  document.getElementById("pie").innerHTML = `
    <div class="contenedor pie-bajo">
      <span>&copy; 2026 NaturaGlow · Cosmética botánica de Lima</span>
      <span>Sistemas Operativos 1ASI0726 · UPC</span>
    </div>`;
}

// ---------- Carrito (se guarda en el navegador) ----------

function leerCarrito() {
  const texto = localStorage.getItem("carrito");
  return texto ? JSON.parse(texto) : [];
}

function guardarCarrito(lista) {
  localStorage.setItem("carrito", JSON.stringify(lista));
  pintarContador();
}

function agregarAlCarrito(producto, cantidad) {
  const lista = leerCarrito();
  const linea = lista.find((item) => item._id === producto._id);

  if (linea) {
    linea.cantidad = linea.cantidad + cantidad;
  } else {
    lista.push({
      _id: producto._id,
      nombre: producto.nombre,
      precio: producto.precio,
      categoria: producto.categoria, // para calcular los códigos de descuento por categoría
      imagen: producto.imagen,
      cantidad: cantidad,
    });
  }
  guardarCarrito(lista);
}

function totalUnidades() {
  let total = 0;
  for (const item of leerCarrito()) {
    total = total + item.cantidad;
  }
  return total;
}

function pintarContador() {
  const contador = document.getElementById("contador");
  if (contador) contador.textContent = totalUnidades();
}

// Botón "Añadir al carrito" de las tarjetas
function clicAgregar(id) {
  const producto = PRODUCTOS.find((p) => p._id === id);
  agregarAlCarrito(producto, 1);
  avisar(producto.nombre + " añadido al carrito");
}

// ---------- Aviso emergente ----------

let relojAviso;

function avisar(texto, tipo = "exito") {
  let caja = document.getElementById("brindis");
  if (!caja) {
    caja = document.createElement("div");
    caja.id = "brindis";
    document.body.appendChild(caja);
  }
  caja.textContent = texto;
  caja.className = "brindis brindis-visible" + (tipo === "error" ? " brindis-error" : "");

  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => {
    caja.className = "brindis";
  }, 3000);
}

// ---------- Ayudas ----------

// Lee un valor de la dirección, por ejemplo detalle.html?id=123
function valorDeLaUrl(nombre) {
  return new URLSearchParams(window.location.search).get(nombre);
}

// Para comentar, dar me gusta o comprar hay que haber entrado
function necesitaSesion() {
  if (leerSesion()) return true;
  avisar("Inicia sesión para continuar", "error");
  setTimeout(() => {
    window.location.href = "login.html";
  }, 1200);
  return false;
}

// Si la foto no existe se muestra la genérica
function htmlImagen(ruta, texto) {
  return `<img src="${limpiar(ruta || "img/productos/generico.jpg")}" alt="${limpiar(texto)}" class="foto"
            onerror="this.src='img/productos/generico.jpg'">`;
}

// Círculo con la inicial; si la persona tiene foto, la foto va encima
function htmlAvatar(persona, clase = "") {
  const inicial = limpiar(persona.nombre.charAt(0));
  let foto = "";
  if (persona.foto) {
    foto = `<img src="${limpiar(persona.foto)}" alt="" onerror="this.remove()">`;
  }
  return `<span class="avatar ${clase}">${inicial}${foto}</span>`;
}

// Foto + nombre + @usuario, con enlace a su perfil
function htmlPersona(persona, extra = "") {
  return `
    <a href="perfil.html?id=${persona._id}" class="persona">
      ${htmlAvatar(persona)}
      <span><strong>${limpiar(persona.nombre)}</strong><span class="tenue">${limpiar(persona.usuario)} ${extra}</span></span>
    </a>`;
}

function htmlTarjeta(producto) {
  return `
    <div class="producto">
      <a href="detalle.html?id=${producto._id}">
        <div class="producto-imagen">
          ${producto.organico ? '<span class="insignia">Orgánico</span>' : ""}
          ${htmlImagen(producto.imagen, producto.nombre)}
        </div>
      </a>
      <div class="producto-datos">
        <span class="producto-categoria">${limpiar(producto.categoria)}</span>
        <h3><a href="detalle.html?id=${producto._id}">${limpiar(producto.nombre)}</a></h3>
        <span class="producto-precio">${formatoSoles(producto.precio)}</span>
        <button class="producto-boton" onclick="clicAgregar('${producto._id}')">Añadir al carrito</button>
      </div>
    </div>`;
}

// Todas las páginas de la tienda arrancan con su cabecera y su pie
crearCabecera();
crearPie();
