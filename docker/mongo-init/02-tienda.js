// Datos de la tienda y de la parte social (me gusta, seguidores, comentarios).
// Se ejecuta solo la primera vez que arranca el contenedor (después de 01-naturaglow.js).
// También se puede volver a ejecutar a mano sin duplicar nada:
//   docker exec naturaglow mongosh NATURAGLOW_DB /docker-entrypoint-initdb.d/02-tienda.js
// o, si el contenedor no tiene la carpeta montada:
//   docker cp docker/mongo-init/02-tienda.js naturaglow:/tmp/02-tienda.js
//   docker exec naturaglow mongosh NATURAGLOW_DB /tmp/02-tienda.js

const d = db.getSiblingDB("NATURAGLOW_DB");

// Ids fijos para que el script se pueda repetir sin crear copias
function id(numero) {
  return ObjectId("6b1000000000000000" + String(numero).padStart(6, "0"));
}

// Inserta cada documento solo si su _id todavía no existe.
// Si ya hay uno igual con otro _id (por ejemplo, un me gusta que se quitó y se volvió a dar), se salta.
function insertarSiNoExiste(coleccion, documentos) {
  for (const doc of documentos) {
    const { _id, ...resto } = doc;
    try {
      d.getCollection(coleccion).updateOne({ _id: _id }, { $setOnInsert: resto }, { upsert: true });
    } catch (e) {
      if (e.code !== 11000) throw e;
    }
  }
}

function crearOActualizarColeccion(nombre, validator) {
  if (d.getCollectionNames().includes(nombre)) {
    d.runCommand({ collMod: nombre, validator: validator });
  } else {
    d.createCollection(nombre, { validator: validator });
  }
}

// ---------- Usuarios de prueba (contraseña: 123456) ----------
const CLAVE_123456 = "$2b$10$Iqcv7C9FewCilQc92.8uYePkJMiR0hvyo5fw6UZ/T.zdq7D7I/4E6";

// Los usuarios de 01-naturaglow.js no traen contraseña: se les pone 123456
d.usuarios.updateMany({ password_hash: { $exists: false } }, { $set: { password_hash: CLAVE_123456 } });

const ANA = ObjectId("6aee7f2a69f1661b10cae125");
const LUIS = ObjectId("6aee7f2a69f1661b10cae126");
const CAMILA = ObjectId("6aee7f2a69f1661b10cae127");
const VALERIA = id(401);
const DIEGO = id(402);

insertarSiNoExiste("usuarios", [
  { _id: VALERIA, nombre: "Valeria Quispe", email: "valeria.quispe@mail.com", telefono: "987654324", rol: "cliente", activo: true, fecha_registro: new Date("2026-03-04"), password_hash: CLAVE_123456 },
  { _id: DIEGO, nombre: "Diego Flores", email: "diego.flores@mail.com", telefono: "987654325", rol: "cliente", activo: true, fecha_registro: new Date("2026-03-18"), password_hash: CLAVE_123456 },
]);

insertarSiNoExiste("perfiles", [
  { _id: id(411), usuario_id: VALERIA, usuario: "@valeq", bio: "Piel sensible y cero perfume. Leo cada etiqueta.", tipo_piel: "sensible", seguidores: 0, siguiendo: 0 },
  { _id: id(412), usuario_id: DIEGO, usuario: "@diegof", bio: "Cuidado capilar sin complicaciones.", tipo_piel: "normal", seguidores: 0, siguiendo: 0 },
]);

// Las fotos de perfil de 01-naturaglow.js no existen en public/img: se quitan
// y la página muestra la inicial del nombre en su lugar
d.perfiles.updateMany(
  { foto: { $in: ["img/perfiles/ana.jpg", "img/perfiles/luis.jpg", "img/perfiles/camila.jpg"] } },
  { $unset: { foto: "" } }
);

// ---------- Administrador de sistema y códigos de descuento ----------
// Agrega reglas nuevas al validador de una colección sin borrar las que ya tiene
function agregarAlValidador(coleccion, cambiar) {
  const validador = d.getCollectionInfos({ name: coleccion })[0].options.validator;
  cambiar(validador.$jsonSchema.properties);
  d.runCommand({ collMod: coleccion, validator: validador });
}

agregarAlValidador("usuarios", function (props) {
  props.rol.enum = ["cliente", "admin", "sistema"];
});
agregarAlValidador("pedidos", function (props) {
  props.descuento = { bsonType: ["double", "int", "decimal"], minimum: 0 };
  props.codigo_promocion = { bsonType: "string", minLength: 4, maxLength: 20 };
});

// Administrador general: ve y modifica todas las colecciones desde el panel
insertarSiNoExiste("usuarios", [
  { _id: id(403), nombre: "Administrador General", email: "sistema@naturaglow.pe", telefono: "941000000", rol: "sistema", activo: true, fecha_registro: new Date("2026-01-01"), password_hash: CLAVE_123456 },
]);

// Los códigos de prueba quedan vigentes hasta mediados de 2027
d.promociones.updateMany({}, { $set: { fin: new Date("2027-06-30") } });

// ---------- Productos con sus fotos ----------
const ALOE = ObjectId("6aee7fa069f1661b10cae12c");
const VITC = ObjectId("6aee7fa069f1661b10cae12d");
const ROMERO = ObjectId("6aee7fa069f1661b10cae12e");
const LAVANDA = ObjectId("6aee7fa069f1661b10cae12f");

d.productos.updateOne({ _id: ALOE }, { $set: { imagen: "img/productos/crema-aloe.jpg" } });
d.productos.updateOne({ _id: VITC }, { $set: { imagen: "img/productos/serum-vitc.jpg" } });
d.productos.updateOne({ _id: ROMERO }, { $set: { imagen: "img/productos/shampoo-romero.jpg" } });
d.productos.updateOne({ _id: LAVANDA }, { $set: { imagen: "img/productos/lavanda.jpg" } });

insertarSiNoExiste("productos", [
  { _id: id(101), nombre: "Shampoo de coco", categoria: "Cuidado capilar", precio: 34.9, organico: true, envase: "botella", imagen: "img/productos/shampoo-coco.jpg", ingredientes: ["aceite de coco", "aloe vera"] },
  { _id: id(102), nombre: "Acondicionador de coco", categoria: "Cuidado capilar", precio: 36, organico: true, envase: "botella", imagen: "img/productos/acond-coco.jpg", ingredientes: ["aceite de coco", "manteca de karité"] },
  { _id: id(103), nombre: "Sérum de ácido hialurónico", categoria: "Cuidado facial", precio: 59.9, organico: true, envase: "gotero", imagen: "img/productos/serum-hialuronico.jpg", ingredientes: ["ácido hialurónico", "niacinamida"] },
  { _id: id(104), nombre: "Agua micelar de rosas", categoria: "Cuidado facial", precio: 32, organico: true, envase: "botella", imagen: "img/productos/agua-micelar.jpg", ingredientes: ["agua de rosas", "glicerina vegetal"] },
  { _id: id(105), nombre: "Tónico de ortiga y romero", categoria: "Cuidado capilar", precio: 29.9, organico: true, envase: "botella", imagen: "img/productos/tonico-ortiga-romero.jpg", ingredientes: ["extracto de ortiga", "extracto de romero"] },
  { _id: id(106), nombre: "Aceite esencial de menta", categoria: "Aromaterapia", precio: 26, organico: true, envase: "gotero", imagen: "img/productos/aceite-menta.jpg", ingredientes: ["mentha piperita"] },
  { _id: id(107), nombre: "Bruma de azahar", categoria: "Aromaterapia", precio: 31.5, organico: false, envase: "botella", imagen: "img/productos/bruma-azahar.jpg", ingredientes: ["agua de azahar", "aceite de naranja"] },
  { _id: id(108), nombre: "Mascarilla de arcilla verde", categoria: "Cuidado facial", precio: 39, organico: true, envase: "tarro", imagen: "img/productos/arcilla-verde.jpg", ingredientes: ["arcilla verde", "aloe vera"] },
]);

insertarSiNoExiste("inventario", [
  { _id: id(201), producto_id: id(101), almacen: "Lima Centro", stock: 35, stock_minimo: 10, ultima_reposicion: new Date("2026-11-10") },
  { _id: id(202), producto_id: id(102), almacen: "Lima Centro", stock: 28, stock_minimo: 10, ultima_reposicion: new Date("2026-11-10") },
  { _id: id(203), producto_id: id(103), almacen: "Lima Sur", stock: 18, stock_minimo: 8, ultima_reposicion: new Date("2026-11-12") },
  { _id: id(204), producto_id: id(104), almacen: "Lima Sur", stock: 40, stock_minimo: 12, ultima_reposicion: new Date("2026-11-12") },
  { _id: id(205), producto_id: id(105), almacen: "Lima Centro", stock: 22, stock_minimo: 8, ultima_reposicion: new Date("2026-11-14") },
  { _id: id(206), producto_id: id(106), almacen: "Lima Sur", stock: 50, stock_minimo: 15, ultima_reposicion: new Date("2026-11-14") },
  { _id: id(207), producto_id: id(107), almacen: "Lima Centro", stock: 6, stock_minimo: 10, ultima_reposicion: new Date("2026-11-15") },
  { _id: id(208), producto_id: id(108), almacen: "Lima Sur", stock: 25, stock_minimo: 8, ultima_reposicion: new Date("2026-11-15") },
]);

// ---------- Publicaciones (reseñas de cada producto) ----------
const PUB_ALOE = ObjectId("6aee7fcb69f1661b10cae134");
const PUB_LAVANDA = ObjectId("6aee7fcb69f1661b10cae135");
const PUB_ROMERO = ObjectId("6aee7fcb69f1661b10cae136");

insertarSiNoExiste("publicaciones", [
  { _id: id(301), usuario_id: VALERIA, producto_id: VITC, texto: "El sérum de vitamina C no me irritó, y eso con mi piel ya es mucho. En dos semanas noté menos manchas.", me_gusta: 0, fecha: new Date("2026-11-03T10:00:00Z") },
  { _id: id(302), usuario_id: DIEGO, producto_id: id(101), texto: "Shampoo de coco: deja el cabello suave sin sentirse pesado. Lo compro cada mes.", me_gusta: 0, fecha: new Date("2026-11-04T18:20:00Z") },
  { _id: id(303), usuario_id: CAMILA, producto_id: id(102), texto: "El acondicionador de coco desenreda muy bien. Lo uso junto con el shampoo de la misma línea.", me_gusta: 0, fecha: new Date("2026-11-05T20:10:00Z") },
  { _id: id(304), usuario_id: ANA, producto_id: id(103), texto: "El hialurónico es lo primero que me pongo en la mañana. Textura ligera, se absorbe rápido.", me_gusta: 0, fecha: new Date("2026-11-06T08:30:00Z") },
  { _id: id(305), usuario_id: VALERIA, producto_id: id(104), texto: "El agua micelar quita el maquillaje sin frotar. Para piel sensible, recomendada.", me_gusta: 0, fecha: new Date("2026-11-07T21:45:00Z") },
  { _id: id(306), usuario_id: LUIS, producto_id: id(105), texto: "Llevo un mes con el tónico de ortiga y se me cae menos el cabello. Huele a hierbas, no a perfume.", me_gusta: 0, fecha: new Date("2026-11-08T07:15:00Z") },
  { _id: id(307), usuario_id: DIEGO, producto_id: id(106), texto: "Una gota de menta en el difusor mientras estudio y me concentro más. Dura bastante.", me_gusta: 0, fecha: new Date("2026-11-09T16:00:00Z") },
  { _id: id(308), usuario_id: CAMILA, producto_id: id(107), texto: "La bruma de azahar en la almohada es mi nuevo ritual de noche, junto con la lavanda.", me_gusta: 0, fecha: new Date("2026-11-10T22:30:00Z") },
  { _id: id(309), usuario_id: ANA, producto_id: id(108), texto: "La mascarilla de arcilla verde una vez por semana y los poros se ven más cerrados.", me_gusta: 0, fecha: new Date("2026-11-11T19:00:00Z") },
]);

// ---------- Comentarios: al menos 2 por producto ----------
insertarSiNoExiste("comentarios", [
  { _id: id(501), publicacion_id: PUB_ALOE, usuario_id: VALERIA, texto: "¿Sirve para piel sensible? Estoy por comprarla.", fecha: new Date("2026-10-29T09:00:00Z") },
  { _id: id(502), publicacion_id: PUB_LAVANDA, usuario_id: DIEGO, texto: "La compré por esta reseña y duermo mucho mejor.", fecha: new Date("2026-10-31T23:10:00Z") },
  { _id: id(503), publicacion_id: PUB_ROMERO, usuario_id: ANA, texto: "Lo uso día por medio y el cabello dura más limpio.", fecha: new Date("2026-11-02T12:00:00Z") },
  { _id: id(504), publicacion_id: id(301), usuario_id: ANA, texto: "A mí también me funcionó, lo uso con protector solar.", fecha: new Date("2026-11-03T15:00:00Z") },
  { _id: id(505), publicacion_id: id(301), usuario_id: CAMILA, texto: "¿Lo usas de día o de noche?", fecha: new Date("2026-11-03T17:20:00Z") },
  { _id: id(506), publicacion_id: id(302), usuario_id: LUIS, texto: "Lo compré la semana pasada, muy recomendado.", fecha: new Date("2026-11-05T09:40:00Z") },
  { _id: id(507), publicacion_id: id(302), usuario_id: VALERIA, texto: "El olor a coco es suave, no empalaga.", fecha: new Date("2026-11-05T13:00:00Z") },
  { _id: id(508), publicacion_id: id(303), usuario_id: DIEGO, texto: "Buena combinación con el shampoo, lo confirmo.", fecha: new Date("2026-11-06T10:15:00Z") },
  { _id: id(509), publicacion_id: id(303), usuario_id: ANA, texto: "¿Sirve para cabello rizado?", fecha: new Date("2026-11-06T11:30:00Z") },
  { _id: id(510), publicacion_id: id(304), usuario_id: CAMILA, texto: "Con piel seca se nota mucho la diferencia.", fecha: new Date("2026-11-06T14:00:00Z") },
  { _id: id(511), publicacion_id: id(304), usuario_id: LUIS, texto: "Lo compré para mi hermana y le encantó.", fecha: new Date("2026-11-07T08:00:00Z") },
  { _id: id(512), publicacion_id: id(305), usuario_id: CAMILA, texto: "También limpia bien el protector solar.", fecha: new Date("2026-11-08T09:20:00Z") },
  { _id: id(513), publicacion_id: id(305), usuario_id: DIEGO, texto: "Mi novia lo usa todos los días, cero irritación.", fecha: new Date("2026-11-08T18:00:00Z") },
  { _id: id(514), publicacion_id: id(306), usuario_id: ANA, texto: "Se lo recomendé a mi papá, a ver qué tal.", fecha: new Date("2026-11-08T20:00:00Z") },
  { _id: id(515), publicacion_id: id(306), usuario_id: DIEGO, texto: "¿Se aplica con el cabello seco o mojado?", fecha: new Date("2026-11-09T07:30:00Z") },
  { _id: id(516), publicacion_id: id(307), usuario_id: VALERIA, texto: "Lo uso en época de exámenes, ayuda bastante.", fecha: new Date("2026-11-09T19:00:00Z") },
  { _id: id(517), publicacion_id: id(307), usuario_id: CAMILA, texto: "Pruébalo mezclado con lavanda.", fecha: new Date("2026-11-10T08:45:00Z") },
  { _id: id(518), publicacion_id: id(308), usuario_id: ANA, texto: "Me lo llevo en mi próximo pedido.", fecha: new Date("2026-11-11T10:00:00Z") },
  { _id: id(519), publicacion_id: id(308), usuario_id: LUIS, texto: "El olor es muy agradable y se va rápido.", fecha: new Date("2026-11-11T12:30:00Z") },
  { _id: id(520), publicacion_id: id(309), usuario_id: VALERIA, texto: "¿No reseca? Tengo la piel mixta.", fecha: new Date("2026-11-12T09:00:00Z") },
  { _id: id(521), publicacion_id: id(309), usuario_id: CAMILA, texto: "Yo la dejo solo 10 minutos y queda perfecta.", fecha: new Date("2026-11-12T13:15:00Z") },
]);

// ---------- me_gusta: ahora también para comentarios ----------
// Un me gusta de publicación:  { publicacion_id, usuario_id }
// Un me gusta de comentario:   { publicacion_id, comentario_id, usuario_id }
crearOActualizarColeccion("me_gusta", {
  $jsonSchema: {
    bsonType: "object",
    additionalProperties: false,
    required: ["publicacion_id", "usuario_id"],
    properties: {
      _id: { bsonType: "objectId" },
      publicacion_id: { bsonType: "objectId" },
      comentario_id: { bsonType: "objectId", description: "solo si el me gusta es de un comentario" },
      usuario_id: { bsonType: "objectId" },
      fecha: { bsonType: "date" },
    },
  },
});

// El índice antiguo no dejaba dar me gusta a dos comentarios de la misma publicación
try { d.me_gusta.dropIndex("publicacion_id_1_usuario_id_1"); } catch (e) {}
d.me_gusta.createIndex({ publicacion_id: 1, comentario_id: 1, usuario_id: 1 }, { unique: true });

insertarSiNoExiste("me_gusta", [
  // los que ya existían en la base
  { _id: ObjectId("6aee7fd769f1661b10cae13a"), publicacion_id: PUB_ALOE, usuario_id: LUIS, fecha: new Date("2026-10-28T10:10:00Z") },
  { _id: ObjectId("6aee7fd769f1661b10cae13b"), publicacion_id: PUB_ALOE, usuario_id: CAMILA, fecha: new Date("2026-10-28T10:55:00Z") },
  { _id: ObjectId("6aee7fd769f1661b10cae13c"), publicacion_id: PUB_LAVANDA, usuario_id: ANA, fecha: new Date("2026-10-30T07:40:00Z") },
  // publicaciones
  { _id: id(601), publicacion_id: PUB_ALOE, usuario_id: VALERIA, fecha: new Date("2026-10-29T09:05:00Z") },
  { _id: id(602), publicacion_id: PUB_LAVANDA, usuario_id: DIEGO, fecha: new Date("2026-10-31T23:00:00Z") },
  { _id: id(603), publicacion_id: PUB_LAVANDA, usuario_id: LUIS, fecha: new Date("2026-11-01T08:00:00Z") },
  { _id: id(604), publicacion_id: PUB_ROMERO, usuario_id: ANA, fecha: new Date("2026-11-02T12:05:00Z") },
  { _id: id(605), publicacion_id: id(301), usuario_id: ANA, fecha: new Date("2026-11-03T15:01:00Z") },
  { _id: id(606), publicacion_id: id(301), usuario_id: CAMILA, fecha: new Date("2026-11-03T17:21:00Z") },
  { _id: id(607), publicacion_id: id(301), usuario_id: DIEGO, fecha: new Date("2026-11-04T10:00:00Z") },
  { _id: id(608), publicacion_id: id(302), usuario_id: LUIS, fecha: new Date("2026-11-05T09:41:00Z") },
  { _id: id(609), publicacion_id: id(302), usuario_id: VALERIA, fecha: new Date("2026-11-05T13:01:00Z") },
  { _id: id(610), publicacion_id: id(303), usuario_id: DIEGO, fecha: new Date("2026-11-06T10:16:00Z") },
  { _id: id(611), publicacion_id: id(304), usuario_id: CAMILA, fecha: new Date("2026-11-06T14:01:00Z") },
  { _id: id(612), publicacion_id: id(304), usuario_id: LUIS, fecha: new Date("2026-11-07T08:01:00Z") },
  { _id: id(613), publicacion_id: id(304), usuario_id: VALERIA, fecha: new Date("2026-11-07T09:00:00Z") },
  { _id: id(614), publicacion_id: id(305), usuario_id: CAMILA, fecha: new Date("2026-11-08T09:21:00Z") },
  { _id: id(615), publicacion_id: id(306), usuario_id: ANA, fecha: new Date("2026-11-08T20:01:00Z") },
  { _id: id(616), publicacion_id: id(306), usuario_id: DIEGO, fecha: new Date("2026-11-09T07:31:00Z") },
  { _id: id(617), publicacion_id: id(307), usuario_id: VALERIA, fecha: new Date("2026-11-09T19:01:00Z") },
  { _id: id(618), publicacion_id: id(308), usuario_id: ANA, fecha: new Date("2026-11-11T10:01:00Z") },
  { _id: id(619), publicacion_id: id(308), usuario_id: LUIS, fecha: new Date("2026-11-11T12:31:00Z") },
  { _id: id(620), publicacion_id: id(309), usuario_id: CAMILA, fecha: new Date("2026-11-12T13:16:00Z") },
  // comentarios
  { _id: id(651), publicacion_id: PUB_ALOE, comentario_id: ObjectId("6aee7fd169f1661b10cae137"), usuario_id: ANA, fecha: new Date("2026-10-28T12:00:00Z") },
  { _id: id(652), publicacion_id: PUB_ALOE, comentario_id: ObjectId("6aee7fd169f1661b10cae137"), usuario_id: VALERIA, fecha: new Date("2026-10-29T09:10:00Z") },
  { _id: id(653), publicacion_id: PUB_LAVANDA, comentario_id: id(502), usuario_id: CAMILA, fecha: new Date("2026-11-01T09:00:00Z") },
  { _id: id(654), publicacion_id: PUB_ROMERO, comentario_id: ObjectId("6aee7fd169f1661b10cae139"), usuario_id: LUIS, fecha: new Date("2026-11-01T19:00:00Z") },
  { _id: id(655), publicacion_id: id(301), comentario_id: id(504), usuario_id: VALERIA, fecha: new Date("2026-11-03T16:00:00Z") },
  { _id: id(656), publicacion_id: id(302), comentario_id: id(506), usuario_id: DIEGO, fecha: new Date("2026-11-05T10:00:00Z") },
  { _id: id(657), publicacion_id: id(302), comentario_id: id(507), usuario_id: DIEGO, fecha: new Date("2026-11-05T13:30:00Z") },
  { _id: id(658), publicacion_id: id(304), comentario_id: id(510), usuario_id: ANA, fecha: new Date("2026-11-06T15:00:00Z") },
  { _id: id(659), publicacion_id: id(305), comentario_id: id(513), usuario_id: VALERIA, fecha: new Date("2026-11-08T19:00:00Z") },
  { _id: id(660), publicacion_id: id(306), comentario_id: id(514), usuario_id: LUIS, fecha: new Date("2026-11-08T21:00:00Z") },
  { _id: id(661), publicacion_id: id(307), comentario_id: id(517), usuario_id: DIEGO, fecha: new Date("2026-11-10T09:00:00Z") },
  { _id: id(662), publicacion_id: id(309), comentario_id: id(521), usuario_id: ANA, fecha: new Date("2026-11-12T14:00:00Z") },
]);

// ---------- seguidores ----------
crearOActualizarColeccion("seguidores", {
  $jsonSchema: {
    bsonType: "object",
    additionalProperties: false,
    required: ["seguidor_id", "seguido_id"],
    properties: {
      _id: { bsonType: "objectId" },
      seguidor_id: { bsonType: "objectId" },
      seguido_id: { bsonType: "objectId" },
      fecha: { bsonType: "date" },
    },
  },
  $expr: { $ne: ["$seguidor_id", "$seguido_id"] },
});
d.seguidores.createIndex({ seguidor_id: 1, seguido_id: 1 }, { unique: true });
d.seguidores.createIndex({ seguido_id: 1 });

insertarSiNoExiste("seguidores", [
  // los que ya existían en la base
  { _id: ObjectId("6aee7fdf69f1661b10cae13d"), seguidor_id: ANA, seguido_id: CAMILA, fecha: new Date("2026-09-14") },
  { _id: ObjectId("6aee7fdf69f1661b10cae13e"), seguidor_id: LUIS, seguido_id: ANA, fecha: new Date("2026-09-30") },
  { _id: ObjectId("6aee7fdf69f1661b10cae13f"), seguidor_id: CAMILA, seguido_id: ANA, fecha: new Date("2026-10-05") },
  // nuevos
  { _id: id(701), seguidor_id: VALERIA, seguido_id: ANA, fecha: new Date("2026-10-20") },
  { _id: id(702), seguidor_id: DIEGO, seguido_id: ANA, fecha: new Date("2026-10-22") },
  { _id: id(703), seguidor_id: VALERIA, seguido_id: CAMILA, fecha: new Date("2026-10-25") },
  { _id: id(704), seguidor_id: DIEGO, seguido_id: CAMILA, fecha: new Date("2026-10-26") },
  { _id: id(705), seguidor_id: ANA, seguido_id: VALERIA, fecha: new Date("2026-11-01") },
  { _id: id(706), seguidor_id: CAMILA, seguido_id: VALERIA, fecha: new Date("2026-11-02") },
  { _id: id(707), seguidor_id: LUIS, seguido_id: DIEGO, fecha: new Date("2026-11-03") },
  { _id: id(708), seguidor_id: ANA, seguido_id: LUIS, fecha: new Date("2026-11-04") },
  { _id: id(709), seguidor_id: DIEGO, seguido_id: LUIS, fecha: new Date("2026-11-05") },
]);

// ---------- Los contadores quedan iguales a los datos reales ----------
d.publicaciones.find().forEach(function (pub) {
  const total = d.me_gusta.countDocuments({ publicacion_id: pub._id, comentario_id: { $exists: false } });
  d.publicaciones.updateOne({ _id: pub._id }, { $set: { me_gusta: total } });
});

d.perfiles.find().forEach(function (perfil) {
  const seguidores = d.seguidores.countDocuments({ seguido_id: perfil.usuario_id });
  const siguiendo = d.seguidores.countDocuments({ seguidor_id: perfil.usuario_id });
  d.perfiles.updateOne({ _id: perfil._id }, { $set: { seguidores: seguidores, siguiendo: siguiendo } });
});

print("Tienda lista: " + d.productos.countDocuments() + " productos, " + d.comentarios.countDocuments() + " comentarios, " + d.me_gusta.countDocuments() + " me gusta");
