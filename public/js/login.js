// Si ya hay una clave guardada, pasa directo al inicio
if (obtenerClave()) {
  window.location.href = "index.html";
}

document.getElementById("formulario").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const clave = valor("clave");

  // Se prueba la clave con una consulta pequeña
  try {
    const respuesta = await fetch(API + "/productos?limit=1", {
      headers: { "x-api-key": clave },
    });

    if (respuesta.ok) {
      localStorage.setItem("claveApi", clave);
      window.location.href = "index.html";
    } else {
      mostrarErrorFormulario("La clave de acceso no es correcta");
    }
  } catch (error) {
    mostrarErrorFormulario("No se pudo conectar con el servidor");
  }
});
