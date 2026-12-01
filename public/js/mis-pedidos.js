if (exigirCliente("mis-pedidos.html")) {
  crearEncabezado("pedidos");
  if (parametro("nuevo")) mostrarAlerta("exito", "¡Gracias por tu compra! Tu pedido quedó registrado y pagado.", "exito");
  cargarPedidos();
  cargarNotificaciones();
}

// La API solo devuelve los pedidos del cliente que inició sesión
async function cargarPedidos() {
  const caja = document.getElementById("pedidos");
  try {
    const { data } = await peticion("/pedidos?limit=50&populate=true");
    if (data.length === 0) {
      caja.innerHTML = '<p class="vacio">Aún no tienes pedidos. <a href="index.html">Ir a la tienda</a></p>';
      return;
    }
    caja.innerHTML = data
      .map(
        (p) => `
        <article class="tarjeta pedido">
          <div class="cabeza">
            <div><strong>Pedido del ${fecha(p.fecha)}</strong><div class="nota">${limpiar(p.direccion)}</div></div>
            <span class="estado ${p.estado}">${p.estado}</span>
          </div>
          <div class="items-pedido">
            ${p.items
              .map((i) => `<div class="item-pedido"><img src="${imagenDe(i.producto_id)}" alt="">${i.cantidad} × ${limpiar(i.producto_id ? i.producto_id.nombre : "Producto")}</div>`)
              .join("")}
          </div>
          <div class="resumen" style="margin-top:12px">
            <div class="fila"><span>Subtotal</span><span>${soles(p.subtotal)}</span></div>
            ${p.descuento ? `<div class="fila descuento"><span>Descuento ${limpiar(p.codigo_promocion || "")}</span><span>− ${soles(p.descuento)}</span></div>` : ""}
            <div class="fila"><span>Envío</span><span>${p.envio ? soles(p.envio) : "Gratis"}</span></div>
            <div class="fila total"><span>Total</span><span>${soles(p.total)}</span></div>
          </div>
          ${p.repartidor_id ? `<p class="nota">Repartidor: ${limpiar(p.repartidor_id.nombre)}</p>` : ""}
        </article>`
      )
      .join("");
  } catch (error) {
    caja.innerHTML = `<p class="vacio">${limpiar(error.message)}</p>`;
  }
}

async function cargarNotificaciones() {
  const caja = document.getElementById("notificaciones");
  try {
    const { data } = await peticion("/notificaciones?limit=20");
    caja.innerHTML = data.length
      ? data
          .map(
            (n) => `
            <div class="notificacion ${n.leida ? "" : "nueva"}">
              <div>${limpiar(n.texto)}<div class="nota">${fecha(n.fecha)}</div></div>
              ${n.leida ? "" : `<button class="quitar" style="color:var(--verde)" onclick="marcarLeida('${n._id}')">Leída</button>`}
            </div>`
          )
          .join("")
      : '<p class="nota">No tienes notificaciones.</p>';
  } catch (error) {
    caja.innerHTML = `<p class="nota">${limpiar(error.message)}</p>`;
  }
}

async function marcarLeida(id) {
  try {
    await peticion("/notificaciones/" + id, "PUT", { leida: true });
    cargarNotificaciones();
  } catch (error) {
    mostrarAviso(error.message, "error");
  }
}
