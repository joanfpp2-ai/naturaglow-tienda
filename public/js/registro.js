crearEncabezado();

// Registro de un cliente:
//   1. POST /api/usuarios      crea la cuenta (la API la guarda como cliente y cifra la contraseña)
//   2. POST /api/auth/login    inicia sesión con la cuenta nueva
//   3. POST /api/perfiles      crea su perfil de la comunidad (si escribió un usuario o tipo de piel)

document.getElementById("formulario").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  mostrarAlerta("error", "");

  const password = document.getElementById("password").value;
  if (password !== document.getElementById("confirmar").value) {
    mostrarAlerta("error", "Las contraseñas no coinciden");
    return;
  }

  let usuario = valor("usuario").toLowerCase();
  if (usuario && !usuario.startsWith("@")) usuario = "@" + usuario;
  if (usuario && !/^@[a-z0-9_.]{2,29}$/.test(usuario)) {
    mostrarAlerta("error", "El nombre de usuario solo puede tener letras, números, punto o guion bajo");
    return;
  }

  const boton = document.getElementById("botonRegistrar");
  boton.disabled = true;
  try {
    await peticion("/usuarios", "POST", {
      nombre: valor("nombre"),
      email: valor("email"),
      telefono: valor("telefono"),
      password,
    });

    const sesion = await peticion("/auth/login", "POST", { email: valor("email"), password });
    guardarSesion(sesion);

    const tipoPiel = valor("tipoPiel");
    if (usuario || tipoPiel) {
      const perfil = { usuario: usuario || "@" + sesion.usuario._id.slice(-8) };
      if (tipoPiel) perfil.tipo_piel = tipoPiel;
      try {
        await peticion("/perfiles", "POST", perfil);
      } catch {
        // la cuenta ya se creó; el perfil se puede completar después
      }
    }

    const volver = parametro("volver");
    window.location.href = volver && volver !== "panel" ? volver : "index.html";
  } catch (error) {
    mostrarAlerta("error", error.message);
    boton.disabled = false;
  }
});
