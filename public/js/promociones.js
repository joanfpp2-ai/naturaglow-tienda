verificarSesion();
crearMenu();

const modal = document.getElementById("modal");
const formulario = document.getElementById("formulario");

let promociones = [];
let idEditando = null;

async function cargarPromociones() {
  try {
    const respuesta = await peticion("/promociones?limit=100");
    promociones = respuesta.data;
    mostrarPromociones();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function textoDescuento(promocion) {
  if (promocion.tipo === "porcentaje") {
    return promocion.descuento + "% de descuento";
  }
  return formatoSoles(promocion.descuento) + " en el envío";
}

function estadoPromocion(promocion) {
  if (!promocion.activa) return etiqueta("Inactiva", "");
  if (promocion.fin && promocion.fin.slice(0, 10) < fechaDeHoy()) return etiqueta("Vencida", "rojo");
  if (promocion.inicio && promocion.inicio.slice(0, 10) > fechaDeHoy()) return etiqueta("Programada", "azul");
  return etiqueta("Vigente", "verde");
}

function mostrarPromociones() {
  const texto = valor("buscar").toUpperCase();
  const tabla = document.getElementById("tabla");
  const lista = promociones.filter((promocion) => promocion.codigo.includes(texto));

  if (lista.length === 0) {
    tabla.innerHTML = filaVacia(6, "No se encontraron promociones");
    return;
  }

  tabla.innerHTML = lista
    .map((promocion) => {
      let aplica = limpiar(promocion.categoria || "Todas las categorías");
      if (promocion.monto_minimo) {
        aplica += `<br><span class="tenue">Desde ${formatoSoles(promocion.monto_minimo)}</span>`;
      }

      return `
        <tr>
          <td><strong>${limpiar(promocion.codigo)}</strong><br><span class="tenue">${limpiar(promocion.descripcion)}</span></td>
          <td>${textoDescuento(promocion)}</td>
          <td>${aplica}</td>
          <td>${formatoFecha(promocion.inicio)} al ${formatoFecha(promocion.fin)}</td>
          <td>${estadoPromocion(promocion)}</td>
          <td class="acciones">
            <button class="boton-chico" onclick="editarPromocion('${promocion._id}')">Editar</button>
            <button class="boton-chico peligro" onclick="eliminarPromocion('${promocion._id}')">Eliminar</button>
          </td>
        </tr>`;
    })
    .join("");
}

// Un descuento porcentual no puede pasar de 100; uno de envío sí
function actualizarTipo() {
  const campo = document.getElementById("descuento");
  if (valor("tipo") === "porcentaje") {
    document.getElementById("etiquetaDescuento").textContent = "Descuento (%)";
    campo.max = "100";
  } else {
    document.getElementById("etiquetaDescuento").textContent = "Descuento en envío (S/)";
    campo.removeAttribute("max");
  }
}

function nuevaPromocion() {
  idEditando = null;
  formulario.reset();
  document.getElementById("tituloModal").textContent = "Nueva promoción";
  actualizarTipo();
  mostrarErrorFormulario("");
  modal.showModal();
}

function editarPromocion(id) {
  const promocion = promociones.find((p) => p._id === id);
  idEditando = id;

  document.getElementById("tituloModal").textContent = "Editar promoción";
  document.getElementById("codigo").value = promocion.codigo;
  document.getElementById("tipo").value = promocion.tipo;
  document.getElementById("descuento").value = promocion.descuento;
  document.getElementById("montoMinimo").value = promocion.monto_minimo ?? "";
  document.getElementById("descripcion").value = promocion.descripcion || "";
  document.getElementById("categoria").value = promocion.categoria || "";
  document.getElementById("activa").checked = promocion.activa;
  document.getElementById("inicio").value = fechaParaInput(promocion.inicio);
  document.getElementById("fin").value = fechaParaInput(promocion.fin);

  actualizarTipo();
  mostrarErrorFormulario("");
  modal.showModal();
}

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const inicio = valor("inicio");
  const fin = valor("fin");
  if (inicio && fin && fin <= inicio) {
    mostrarErrorFormulario("La fecha de fin debe ser posterior a la de inicio");
    return;
  }

  const datos = {
    codigo: valor("codigo"),
    tipo: valor("tipo"),
    descuento: numero("descuento"),
    monto_minimo: numero("montoMinimo"),
    descripcion: valor("descripcion"),
    categoria: valor("categoria"),
    activa: marcado("activa"),
    inicio: inicio,
    fin: fin,
  };

  try {
    if (idEditando) {
      await peticion("/promociones/" + idEditando, "PUT", datos);
    } else {
      await peticion("/promociones", "POST", quitarVacios(datos));
    }
    modal.close();
    mostrarAviso("Promoción guardada");
    cargarPromociones();
  } catch (error) {
    mostrarErrorFormulario(error.message);
  }
});

async function eliminarPromocion(id) {
  const promocion = promociones.find((p) => p._id === id);
  const eliminado = await confirmarEliminar("/promociones/" + id, `¿Eliminar la promoción ${promocion.codigo}?`);
  if (eliminado) cargarPromociones();
}

cargarPromociones();
