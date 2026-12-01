verificarSesion();
crearMenu();

async function cargarInicio() {
  try {
    const [productos, pedidos, clientes, inventario] = await Promise.all([
      peticion("/productos?limit=1"),
      peticion("/pedidos?limit=100&populate=true"),
      peticion("/usuarios?rol=cliente&limit=1"),
      peticion("/inventario?limit=100&populate=true"),
    ]);

    document.getElementById("totalProductos").textContent = productos.total;
    document.getElementById("totalPedidos").textContent = pedidos.total;
    document.getElementById("totalClientes").textContent = clientes.total;

    let ventas = 0;
    for (const pedido of pedidos.data) {
      if (pedido.estado !== "cancelado") {
        ventas += pedido.total;
      }
    }
    document.getElementById("totalVentas").textContent = formatoSoles(ventas);

    mostrarUltimosPedidos(pedidos.data.slice(0, 5));
    mostrarStockBajo(inventario.data);
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}

function mostrarUltimosPedidos(pedidos) {
  const tabla = document.getElementById("tablaPedidos");

  if (pedidos.length === 0) {
    tabla.innerHTML = filaVacia(4, "Todavía no hay pedidos");
    return;
  }

  tabla.innerHTML = pedidos
    .map((pedido) => `
      <tr>
        <td>${nombreDe(pedido.usuario_id)}</td>
        <td>${formatoFecha(pedido.fecha)}</td>
        <td>${formatoSoles(pedido.total)}</td>
        <td>${etiquetaEstado(pedido.estado)}</td>
      </tr>`)
    .join("");
}

function mostrarStockBajo(inventario) {
  const tabla = document.getElementById("tablaStock");
  const bajos = inventario.filter((item) => item.stock_minimo !== undefined && item.stock <= item.stock_minimo);

  if (bajos.length === 0) {
    tabla.innerHTML = filaVacia(2, "Todo el stock está en orden");
    return;
  }

  tabla.innerHTML = bajos
    .map((item) => `
      <tr>
        <td>${nombreDe(item.producto_id)}<br><span class="tenue">${item.almacen}</span></td>
        <td>${etiqueta(item.stock + " / " + item.stock_minimo, "rojo")}</td>
      </tr>`)
    .join("");
}

cargarInicio();
