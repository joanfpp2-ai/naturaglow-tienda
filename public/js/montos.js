// Cálculo de montos para mostrar al cliente.
// Es solo una vista previa: el total real lo calcula la API al registrar el pedido.

// Busca una promoción vigente por su código
async function buscarPromocion(codigo) {
  const { data } = await peticion("/promociones?activa=true&codigo=" + encodeURIComponent(codigo.toUpperCase()));
  const promo = data[0];
  const hoy = new Date();
  if (!promo || (promo.inicio && new Date(promo.inicio) > hoy) || (promo.fin && new Date(promo.fin) < hoy)) {
    throw new Error("Ese código no existe o ya venció");
  }
  return promo;
}

// lineas: [{ producto, cantidad }]
function calcularMontos(lineas, promo) {
  const subtotal = lineas.reduce((s, l) => s + l.producto.precio * l.cantidad, 0);
  let envio = subtotal >= ENVIO_GRATIS_DESDE || subtotal === 0 ? 0 : ENVIO;
  let descuento = 0;
  let aviso = "";

  if (promo) {
    if (promo.monto_minimo && subtotal < promo.monto_minimo) {
      aviso = `El código ${promo.codigo} aplica desde ${soles(promo.monto_minimo)}`;
    } else if (promo.tipo === "envio") {
      envio = 0;
    } else {
      const base = lineas
        .filter((l) => !promo.categoria || l.producto.categoria === promo.categoria)
        .reduce((s, l) => s + l.producto.precio * l.cantidad, 0);
      if (base === 0) aviso = `El código ${promo.codigo} solo aplica a ${promo.categoria}`;
      descuento = Math.round(base * promo.descuento) / 100;
    }
  }
  const total = Math.round((subtotal - descuento + envio) * 100) / 100;
  return { subtotal, envio, descuento, total, aviso };
}

function htmlMontos(m, promo) {
  return `
    <div class="fila"><span>Subtotal</span><span>${soles(m.subtotal)}</span></div>
    ${m.descuento > 0 ? `<div class="fila descuento"><span>Descuento ${limpiar(promo.codigo)}</span><span>− ${soles(m.descuento)}</span></div>` : ""}
    <div class="fila"><span>Envío</span><span>${m.envio === 0 ? "Gratis" : soles(m.envio)}</span></div>
    <div class="fila total"><span>Total</span><span>${soles(m.total)}</span></div>`;
}
