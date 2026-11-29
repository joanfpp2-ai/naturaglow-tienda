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
la **primera vez** que arranca, con todas sus colecciones, validadores, índices y datos de ejemplo
(script en `docker/mongo-init/01-naturaglow.js`). Los datos se guardan en el volumen `mongo_data`.

- Reiniciar la base desde cero: `docker compose down -v` y luego `docker compose up -d`.
- Si ya tienes otro contenedor llamado `naturaglow` o usando el puerto 27017, detenlo y
  elimínalo primero: `docker stop naturaglow` y `docker rm naturaglow`.

## Interfaz web (capa de presentación)

Con el servidor encendido abre `http://localhost:3000` e ingresa la `API_KEY` como clave de acceso.

Está hecha con HTML, CSS y JavaScript sin librerías, en la carpeta `public/`:

```
public/
├── index.html          Inicio: resumen de la tienda
├── login.html          Ingreso con la clave de acceso
├── productos.html      ... una página por cada colección
├── css/estilos.css     Estilos de todo el sitio
├── img/icono.svg
└── js/
    ├── comun.js        Funciones compartidas (API, menú, formatos, avisos)
    └── productos.js    ... un archivo por página
```

## Autenticación

Todas las rutas bajo `/api` exigen el header `x-api-key: <API_KEY>`.
`GET /health` es pública.

## Endpoints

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
