# NaturaGlow: tienda online de cosmética natural

Arquitectura de tres capas con contenedores Docker:

| Capa | Qué es | Dónde está |
|---|---|---|
| Presentación | Tienda online para clientes y panel de gestión | `public/` (tienda) y `public/panel/` (panel) |
| Aplicación | API REST en Node.js 22, Express 5 y Mongoose 9 | `src/` |
| Datos | MongoDB 9.0.4 con la base `NATURAGLOW_DB` | `docker/mongo-init/` |

## Puesta en marcha

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone <este repositorio>
cd naturaglow-tienda
cp .env.example .env.development   # y escribe una API_KEY
docker compose up -d --build
```

- Tienda: http://localhost:3000
- Panel de gestión: http://localhost:3000/panel/ (se entra con una cuenta de admin o de sistema)
- Reiniciar la base con los datos iniciales: `docker compose down -v` y luego `docker compose up -d --build`

## Roles y cuentas de prueba

| Rol | Qué puede hacer | Cuenta de prueba |
|---|---|---|
| **Cliente** | Se registra, compra, ve sus pedidos y notificaciones, publica reseñas y comenta | `ana.torres@mail.com` / `Cliente123`, o crea una cuenta nueva |
| **Admin de tienda** | Publica productos con su imagen, maneja el inventario, las promociones, los repartidores y el estado de los pedidos | `admin@naturaglow.pe` / `Admin123` |
| **Administrador de sistema** | Administrador general: ve y gestiona todas las colecciones desde el panel | `sistema@naturaglow.pe` / `Sistema123` |

Todos entran por la misma página, `login.html`. El cliente vuelve a la tienda y los administradores pasan al panel.

## Flujo de compra

1. **Catálogo** (`index.html`): productos con imagen, precio y stock real (`GET /api/productos`, `GET /api/inventario`).
2. **Ficha del producto** (`producto.html`): detalle, reseñas y comentarios (`GET /api/publicaciones`, `GET /api/comentarios`).
3. **Carrito** (`carrito.html`): se guarda en el navegador; acepta códigos como `NATURA10` (`GET /api/promociones`).
4. **Registro** (`registro.html`): `POST /api/usuarios` crea la cuenta como cliente, `POST /api/auth/login` inicia sesión y `POST /api/perfiles` crea su perfil de la comunidad.
5. **Compra** (`checkout.html`): dirección y método de pago (`POST /api/metodos-pago`), luego `POST /api/pedidos`.
   La API toma los precios reales, aplica el descuento y el envío (S/ 10, gratis desde S/ 150), valida el stock, lo descuenta del inventario, deja el pedido como pagado y crea una notificación.
6. **Mis pedidos** (`mis-pedidos.html`): pedidos y notificaciones del cliente. Cuando el admin cambia el estado a enviado o entregado, el cliente recibe un aviso.

## Autenticación

- `POST /api/auth/login` con `{ email, password }` devuelve un token. Se envía como `Authorization: Bearer <token>`.
- La cabecera `x-api-key: <API_KEY>` sigue funcionando para Postman y se trata como rol sistema.
- Las contraseñas se guardan cifradas con bcrypt y nunca se devuelven.

## Endpoints y permisos

Cada recurso tiene `GET /`, `GET /:id`, `POST /`, `PUT /:id` y `DELETE /:id`. Los permisos están en `src/config/permisos.js`.

| Recurso | Leer | Crear | Editar / borrar |
|---|---|---|---|
| `/api/productos`, `/api/inventario`, `/api/promociones` | público | admin, sistema | admin, sistema |
| `/api/publicaciones`, `/api/comentarios` | público | clientes con sesión, admin y sistema | el autor, admin o sistema |
| `/api/pedidos` | el cliente ve solo los suyos; admin y sistema ven todos | cliente (compra), admin, sistema | admin, sistema |
| `/api/metodos-pago` | el cliente ve solo los suyos; admin y sistema ven todos | cliente, sistema | el dueño o sistema |
| `/api/notificaciones` | el cliente ve solo las suyas | admin, sistema | el dueño (marcar como leída) |
| `/api/perfiles` | con sesión | cliente, sistema | el dueño o sistema |
| `/api/usuarios` | admin, sistema | público (registro como cliente) | sistema |
| `/api/repartidores` | admin, sistema | admin, sistema | admin, sistema |

### Parámetros de listado

- `?page=1&limit=50`: paginación, con un máximo de 100 por página.
- `?sort=-fecha`: orden; el `-` es descendente.
- `?campo=valor`: filtro por cualquier campo del modelo.
- `?populate=true`: rellena las referencias.
