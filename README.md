# naturaglow-v2

API REST (Express 5 + Mongoose) sobre la base de datos MongoDB `NATURAGLOW_DB`.

## Puesta en marcha

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/) y Node.js 22+.

```bash
git clone https://github.com/maxrodev/naturaglow-v2.git
cd naturaglow-v2
cp .env.example .env.development   # y pon tu API_KEY
```

### Opción A: todo en Docker (base de datos + API)

```bash
docker compose up -d --build
```

La API queda en `http://localhost:3000`.

### Opción B: base de datos en Docker y API con Node (para desarrollar)

```bash
docker compose up -d mongo
npm install
npm run dev
```

### La base de datos

El contenedor `naturaglow` (MongoDB 9.0.4, puerto `27017`) crea `NATURAGLOW_DB` automáticamente
la **primera vez** que arranca, con todas sus colecciones, validadores, índices y datos de ejemplo.
Los datos se guardan en el volumen `mongo_data`.

- `docker/mongo-init/01-naturaglow.js`: colecciones, validadores y datos base.
- `docker/mongo-init/02-tienda.js`: productos con fotos, reseñas, comentarios, `me_gusta`,
  `seguidores` y contraseñas de prueba. Se puede volver a ejecutar sin duplicar nada:
  ```bash
  docker cp docker/mongo-init/02-tienda.js naturaglow:/tmp/02-tienda.js
  docker exec naturaglow mongosh NATURAGLOW_DB /tmp/02-tienda.js
  ```
- Reiniciar la base desde cero: `docker compose down -v` y luego `docker compose up -d`.
- Si ya tienes otro contenedor llamado `naturaglow` o usando el puerto 27017, detenlo y
  elimínalo primero: `docker stop naturaglow` y `docker rm naturaglow`.

## Interfaz web (capa de presentación)

Con el servidor encendido abre `http://localhost:3000/login.html`.

| Cuenta de prueba | Correo | Contraseña | Entra a |
|---|---|---|---|
| Administrador de sistema | `sistema@naturaglow.pe` | `123456` | Panel completo (`index.html`) |
| Admin de tienda | `admin@naturaglow.pe` | `123456` | Panel, solo la sección Tienda |
| Cliente | `ana.torres@mail.com` | `123456` | Tienda (`tienda.html`) |

Desde "Crear cuenta" se registran clientes o administradores de tienda (para un administrador se pide la `API_KEY`).
El administrador de sistema crea o cambia el rol de cualquier usuario desde el panel.

### Roles

| Rol | Qué puede hacer |
|---|---|
| **Cliente** | Compra en la tienda, usa códigos de descuento, ve sus pedidos y notificaciones en su perfil, publica reseñas, comenta, da me gusta y sigue a otros clientes |
| **Admin de tienda** (`admin`) | Gestiona productos, inventario, pedidos, promociones y repartidores. Puede consultar usuarios, perfiles, pagos y la comunidad, pero no modificarlos |
| **Administrador de sistema** (`sistema`) | Administrador general: ve y modifica todas las colecciones desde el panel |

Las reglas están en `src/middlewares/apiKey.js` (quién entra al panel) y `src/middlewares/roles.js`
(qué colecciones solo modifica el administrador de sistema), y se aplican en `src/routes/index.js`.

### Códigos de descuento

En el carrito el cliente escribe un código de la colección `promociones`. El servidor revisa que esté
activo y vigente y calcula el descuento al crear el pedido (`src/controllers/tienda.controller.js`):

| Código | Qué hace |
|---|---|
| `NATURA10` | 10 % en cuidado facial |
| `LAVANDA20` | 20 % en aromaterapia |
| `ENVIOGRATIS` | Envío gratis desde S/ 150 |

El pedido guarda el `descuento` y el `codigo_promocion`. Cuando el admin cambia el estado de un pedido
a enviado, entregado o cancelado, el cliente recibe una notificación.

Está hecha con HTML, CSS y JavaScript sin librerías, en la carpeta `public/`:

```
public/
├── login.html          Iniciar sesión y crear cuenta
│
├── tienda.html         TIENDA (clientes): portada
├── catalogo.html       Todos los productos con filtros
├── detalle.html        Un producto: precio, reseñas, comentarios y me gusta
├── carrito.html        Carrito y pago (crea el pedido)
├── perfil.html         Perfil, seguidores, siguiendo, reseñas y pedidos
│
├── index.html          PANEL (administrador): resumen
├── productos.html      ... una página por cada colección
│
├── css/tienda.css      Estilos de la tienda y del login
├── css/estilos.css     Estilos del panel
├── img/                Fotos de productos y de la portada
└── js/
    ├── general.js      Lo que usan todas las páginas: sesión, peticion(), formatos
    ├── tienda.js       Lo común de la tienda: cabecera, carrito, tarjetas
    ├── comun.js        Lo común del panel: menú lateral, formularios
    └── <pagina>.js     Un archivo por página
```

## Autenticación

- `POST /api/auth/login` y `POST /api/auth/registro` devuelven un **token** firmado con la `API_KEY`
  (dura 8 horas). La página lo envía en el header `Authorization: Bearer <token>`.
- **Panel** (`/api/usuarios`, `/api/productos`, ...): sesión de un **admin de tienda** o de un
  **administrador de sistema**, o el header `x-api-key: <API_KEY>` (para Postman o curl, con todos los permisos).
- **Tienda** (`/api/tienda/...`): ver productos y perfiles es público; comprar, comentar,
  dar me gusta, seguir y editar el perfil exigen sesión.
- `GET /health` es pública.

### Rutas de la tienda

| Método | Ruta | Qué hace | Colección |
|---|---|---|---|
| GET | `/api/tienda/productos` | Productos con su stock | `productos`, `inventario` |
| GET | `/api/tienda/productos/:id` | Producto con reseñas, comentarios y me gusta | `publicaciones`, `comentarios`, `me_gusta` |
| GET | `/api/tienda/perfiles/:id` | Perfil (`yo` = el propio), seguidores, siguiendo, pedidos | `perfiles`, `seguidores`, `pedidos` |
| POST | `/api/tienda/publicaciones` | Publica una reseña | `publicaciones` |
| POST | `/api/tienda/comentarios` | Comenta una reseña | `comentarios` |
| POST | `/api/tienda/me-gusta` | Da o quita me gusta (`publicacion_id` o `comentario_id`) | `me_gusta` |
| POST | `/api/tienda/seguir/:id` | Sigue o deja de seguir | `seguidores` |
| PUT | `/api/tienda/mi-perfil` | Guarda nombre, celular, @usuario, bio, tipo de piel, foto | `usuarios`, `perfiles` |
| POST | `/api/tienda/pedidos` | Crea el pedido, aplica el código de descuento y descuenta el stock | `pedidos`, `metodos_pago`, `inventario`, `promociones` |
| GET | `/api/tienda/promociones/:codigo` | Revisa si un código existe y está vigente | `promociones` |
| GET | `/api/tienda/notificaciones` | Notificaciones del cliente que inició sesión | `notificaciones` |
| PUT | `/api/tienda/notificaciones/:id/leida` | Marca una notificación propia como leída | `notificaciones` |

## Endpoints del panel

| Recurso         | Ruta                   | Colección        | Métodos                 |
|-----------------|------------------------|------------------|-------------------------|
| Usuarios        | `/api/usuarios`        | `usuarios`       | GET, POST, PUT, DELETE  |
| Perfiles        | `/api/perfiles`        | `perfiles`       | GET, POST, PUT, DELETE  |
| Productos       | `/api/productos`       | `productos`      | GET, POST, PUT, DELETE  |
| Inventario      | `/api/inventario`      | `inventario`     | GET, POST, PUT, DELETE  |
| Métodos de pago | `/api/metodos-pago`    | `metodos_pago`   | GET, POST, PUT, DELETE  |
| Repartidores    | `/api/repartidores`    | `repartidores`   | GET, POST, PUT, DELETE  |
| Pedidos         | `/api/pedidos`         | `pedidos`        | GET, POST, PUT, DELETE  |
| Promociones     | `/api/promociones`     | `promociones`    | GET, POST, PUT, DELETE  |
| Notificaciones  | `/api/notificaciones`  | `notificaciones` | GET, POST, PUT, DELETE  |
| Publicaciones   | `/api/publicaciones`   | `publicaciones`  | GET, POST, PUT, DELETE  |
| Comentarios     | `/api/comentarios`     | `comentarios`    | GET, POST, PUT, DELETE  |

Cada recurso: `GET /` (lista), `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`.

### Parámetros de listado

- `?page=1&limit=50` — paginación (máx. 100 por página).
- `?sort=-fecha` — orden (`-` = descendente).
- `?campo=valor` — filtro por cualquier campo del modelo. Ej: `/api/comentarios?publicacion_id=...`, `/api/pedidos?estado=pagado`.
- `?populate=true` — rellena las referencias (ej. en pedidos trae usuario, método de pago, repartidor y productos).

### Notas

- **Usuarios:** envía `password` en texto plano; se guarda solo el hash bcrypt en `password_hash`, que nunca se devuelve.
- Los modelos replican los validadores `$jsonSchema` de la BD; los errores de validación devuelven `400` con el detalle por campo, y los duplicados `409`.
