// Si ya hay una sesión guardada, pasa directo
const sesionGuardada = leerSesion();
if (sesionGuardada) {
  irSegunRol(sesionGuardada.usuario.rol);
}

// El administrador va al panel y el cliente a la tienda
function irSegunRol(rol) {
  window.location.href = rol === "admin" || rol === "sistema" ? "index.html" : "tienda.html";
}

function mostrarAvisoLogin(texto) {
  const aviso = document.getElementById("aviso");
  aviso.textContent = texto;
  aviso.className = texto ? "aviso aviso-visible" : "aviso";
}

// ---------- Pestañas ----------

function verPestana(cual) {
  const entrar = cual === "entrar";

  document.getElementById("pestanaEntrar").className = entrar ? "pestana pestana-activa" : "pestana";
  document.getElementById("pestanaCrear").className = entrar ? "pestana" : "pestana pestana-activa";
  document.getElementById("formEntrar").className = entrar ? "" : "oculto";
  document.getElementById("formCrear").className = entrar ? "oculto" : "";

  document.getElementById("titulo").textContent = entrar ? "Entra a tu cuenta" : "Crea tu cuenta";
  document.getElementById("subtitulo").textContent = entrar
    ? "Tu carrito, tus pedidos y tu perfil te esperan."
    : "Toma un minuto. Después compras y comentas en dos toques.";

  mostrarAvisoLogin("");
}

// Muestra el campo "Clave de administrador" solo si eligió Administrador
function cambiarRol() {
  const esAdmin = document.getElementById("nuevoRol").value === "admin";
  document.getElementById("campoClaveAdmin").className = esAdmin ? "campo" : "campo oculto";
}

// ---------- Enviar los datos a la API ----------

// Llama a /api/auth/... sin usar peticion(), porque aquí un 401 significa
// "contraseña incorrecta" y no "sesión vencida"
async function enviar(ruta, datos, boton) {
  const textoBoton = boton.textContent;
  boton.disabled = true;
  boton.textContent = "Un momento...";
  mostrarAvisoLogin("");

  try {
    const respuesta = await fetch(API + ruta, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    const json = await respuesta.json();

    if (!respuesta.ok) {
      mostrarAvisoLogin(mensajeDeError(json));
      return;
    }

    guardarSesion(json);
    irSegunRol(json.usuario.rol);
  } catch (error) {
    mostrarAvisoLogin("No se pudo conectar con el servidor");
  } finally {
    boton.disabled = false;
    boton.textContent = textoBoton;
  }
}

document.getElementById("formEntrar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const datos = {
    email: document.getElementById("correo").value.trim(),
    password: document.getElementById("clave").value,
  };
  enviar("/auth/login", datos, evento.target.querySelector("button"));
});

document.getElementById("formCrear").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const datos = {
    nombre: document.getElementById("nuevoNombre").value.trim(),
    telefono: document.getElementById("nuevoTelefono").value.trim(),
    email: document.getElementById("nuevoCorreo").value.trim(),
    password: document.getElementById("nuevaClave").value,
    rol: document.getElementById("nuevoRol").value,
    clave_admin: document.getElementById("claveAdmin").value,
  };
  enviar("/auth/registro", datos, evento.target.querySelector("button"));
});
