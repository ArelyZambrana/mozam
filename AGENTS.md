# Agentes de IA del proyecto Mozam

Descripción de los agentes de IA que intervienen en el sistema **Mozam**: el que ayudó a construirlo y el que atiende a los clientes dentro de la tienda.

## 1. Resumen

| Campo | Agente de desarrollo | Agente de la tienda (chatbot) |
|---|---|---|
| Modelo | Claude, de Anthropic (Claude Sonnet 5.5), desde la app de Claude | gemma3 (`gemma3:4b`) con Ollama, en la compu de quien corre el proyecto |
| Rol | Desarrollador asistente: diseña, programa, prueba y documenta la tienda, la administración y el backend | Asistente virtual: responde dudas sobre el catálogo, precios, colores, stock y envíos |
| Dirección | Arely Zambrana (responsable del proyecto) | Reglas de conducta fijas y conocimiento leído de MySQL (`backend/src/chatbot/contexto.js`) |
| Cliente | Mozam, tienda de ropa de Cochabamba (@mozam_cb) | Clientes de la tienda |

El sistema tiene tres aplicaciones independientes, cada una con su `package.json`, que se comunican solo por HTTP:

| Carpeta | Qué es | Puerto |
|---|---|---|
| `frontend/` | Tienda web para los clientes (Angular 19) | 4200 |
| `admin/` | Administración para el equipo de Mozam (Angular 19) | 4201 |
| `backend/` | API REST, base de datos y chatbot (Node.js, Express 5, MySQL, Ollama) | 3000 |

## 2. Agente de desarrollo (Claude)

**Lo que hace**

- Lee los materiales que entrega Arely (catálogos en PDF, logo, datos de contacto) y extrae productos, precios, tallas y materiales.
- Propone la arquitectura y escribe el código completo de la tienda, la administración y el backend.
- Diseña el esquema de la base de datos (`backend/database/mozam.sql`) y la API REST.
- Integra el chatbot con Ollama y gemma3.
- Diseña las interfaces: oscura y con el rosa del logo para la tienda; clara y simple para la administración.
- Compila y prueba las aplicaciones en un navegador automatizado y contra una base MySQL, y corrige lo que encuentra.
- Documenta el proyecto (este archivo).

**Lo que no hace**

- No inventa productos, precios ni políticas de la tienda: todo sale del catálogo oficial de Mozam. El stock inicial de cada producto es un valor de arranque (10 unidades) que el equipo ajusta desde la administración.
- No incluye pagos en línea. Los pedidos se cierran por WhatsApp.
- No reemplaza la revisión de Arely: ella valida los datos del negocio antes de publicar.

## 3. Agente de la tienda: chatbot con Ollama y gemma3

### Cómo funciona

1. El cliente escribe en el chat de la tienda (`frontend/src/app/layout/chatbot.component.ts`).
2. El frontend manda la conversación (máximo 8 mensajes) a `POST /api/chat`.
3. El backend arma las instrucciones del modelo leyendo **MySQL** en ese momento:
   - la tabla `conocimiento`, con lo que debe saber sobre Mozam y la tienda web;
   - un resumen del catálogo calculado al momento;
   - la lista de todos los productos con precio y disponibilidad;
   - el detalle (colores, material, stock, avisos) de los productos que **se buscan en la base de datos** según lo que pregunta el cliente (`chatbot/busqueda.js`): palabras del nombre, material, color, categoría y rangos de precio como «menos de 150».
   Las reglas de comportamiento son lo único fijo.
4. El backend llama a Ollama (`/api/chat`, `stream: true`, `temperature: 0.3`, `num_ctx: 6144`) y reenvía la respuesta al navegador a medida que se genera.
5. La pregunta y la respuesta quedan guardadas en la tabla `chat_mensajes`.
6. Cuando la respuesta menciona productos del catálogo, el chat muestra debajo sus tarjetas con foto, precio, disponibilidad y botones para verlos o agregarlos al carrito.

### Qué sabe el chatbot

- **Sobre Mozam:** qué es la tienda, qué vende, estilo, redes sociales y contacto.
- **Sobre la aplicación:** qué es, sus páginas, favoritos, cómo comprar paso a paso, envíos, devoluciones, tallas, disponibilidad y cómo se desarrolló el proyecto.
- **Sobre el catálogo:** todos los productos con precio, colores, material, stock y avisos, más un resumen (cantidad por categoría, rango de precios, agotados, destacados).
- **No está escrito en el código:** el conocimiento vive en la tabla `conocimiento` y se edita desde la administración (agregar, editar, apagar, eliminar). Los productos, precios y stock salen siempre de la tabla `productos`. Cualquier cambio se refleja en la siguiente pregunta, sin reentrenar ni reiniciar.
- **Lo que no sabe:** los pedidos de los clientes ni el contenido de las fotos.

### Instrucciones del modelo (resumen)

- Responder en español, en 4 oraciones o menos, en texto plano.
- Usar solo la información entregada. No inventar productos, precios, colores, stock ni políticas.
- No ofrecer como disponible un producto agotado.
- Usar el nombre exacto de los productos al recomendarlos.
- Si piden algo que no existe, decirlo y sugerir algo parecido del catálogo.
- Si no tiene el dato, decirlo con honestidad y sugerir escribir por WhatsApp.
- No hablar de temas ajenos a la tienda.

### Decisiones de diseño

- **El conocimiento va en el contexto en vez de entrenar o afinar el modelo:** el chatbot siempre refleja lo que hay en MySQL, sin reentrenar y sin tocar el código.
- **Búsqueda en la base antes de responder:** el modelo recibe el detalle de los productos relevantes y no depende de recordar todo el catálogo.
- **Temperatura baja (0.3):** respuestas más estables y menos inventadas.
- **Streaming:** un modelo de 4B parámetros en una compu normal tarda; ver el texto aparecer evita que parezca colgado.
- **Estado visible:** al abrir el chat se comprueba si Ollama está prendido y si el modelo está descargado, y se avisa con un mensaje claro.
- **Límite de uso:** 20 mensajes por minuto por dirección, para no saturar el modelo local.
- **Pedidos fuera del modelo:** gemma3:4b no es confiable para armar pedidos por sí solo, así que el chat solo recomienda y ofrece agregar al carrito; el pedido lo valida el servidor.
- **Probador en la administración:** el equipo puede probar el asistente desde la administración después de cambiar su conocimiento.

### Limitaciones del chatbot

- gemma3:4b es un modelo pequeño: puede equivocarse o ignorar parte de las instrucciones. Por eso el chat avisa que las respuestas pueden tener errores.
- No ve fotos de los productos.
- La primera respuesta tarda más porque Ollama carga el modelo en memoria.
- Funciona solo si Ollama está corriendo en la misma compu que el backend.

## 4. Stack

- **Tienda (`frontend/`) y administración (`admin/`):** Angular 19 con componentes standalone, signals, rutas con carga diferida, `HttpClient` y SCSS con variables CSS. La administración usa un interceptor que agrega el token a cada llamada y guardias de ruta por sesión y rol.
- **Backend:** Node.js, Express 5 y `mysql2` (consultas parametrizadas, transacciones en pedidos y stock). Capas `routes`, `controllers`, `models` y `middlewares`. Autenticación con JWT y contraseñas con scrypt. Subida de fotos con `multer`, validando el contenido real del archivo.
- **Base de datos:** MySQL, tablas `usuarios`, `productos`, `pedidos`, `pedido_items`, `conocimiento` y `chat_mensajes`, definidas en `backend/database/mozam.sql`, que también carga los productos, los temas del chatbot y un administrador inicial.
- **IA:** Ollama con `gemma3:4b`.
- Las aplicaciones de Angular no guardan datos del catálogo: si el backend no responde, avisan con un mensaje claro. La dirección del backend está en `src/app/config/api.ts` de cada una y el backend habilita CORS para ambas (`CORS_ORIGINS`).

## 5. Estructura

```
backend/                       API, base de datos y chatbot (puerto 3000)
├─ database/mozam.sql          Base de datos: tablas y datos iniciales
├─ uploads/                    Fotos subidas desde la administración
├─ .env / .env.example         Puerto, MySQL, JWT, Ollama y CORS
└─ src/
   ├─ index.js                 Arranque: verifica MySQL y levanta el servidor
   ├─ app.js                   Express, CORS, archivos subidos, rutas y errores
   ├─ config/                  env.js (variables) y database.js (pool de MySQL)
   ├─ routes/index.js          Todas las rutas de /api
   ├─ controllers/             Lógica y validación de cada endpoint
   ├─ models/                  Consultas a MySQL
   ├─ middlewares/             auth (JWT y roles), rate-limit, subida de fotos y errores
   ├─ chatbot/                 contexto.js (prompt dinámico), busqueda.js y ollama.js (streaming)
   └─ utils/                   Errores HTTP, contraseñas, tokens y texto
frontend/                      Tienda para clientes (puerto 4200)
├─ public/images/              Logo y fotos de los productos
└─ src/app/
   ├─ config/api.ts            Dirección del backend
   ├─ models/ services/        Catálogo, carrito, favoritos, pedidos y WhatsApp
   ├─ layout/                  Header, footer y chatbot
   ├─ shared/                  Tarjeta de producto
   └─ pages/                   Inicio, catálogo, producto, carrito, favoritos e info
admin/                         Administración para el equipo (puerto 4201)
└─ src/app/
   ├─ config/api.ts            Dirección del backend
   ├─ services/                API, sesión (JWT), avisos y guardias
   ├─ layout/shell.component   Menú lateral y estructura
   ├─ shared/                  Íconos y ventana de confirmación
   └─ pages/                   Ingreso, resumen, productos, pedidos, asistente,
                               conversaciones, usuarios y mi cuenta
```

## Puesta en marcha

1. Importar la base: `mysql -u root -p < backend/database/mozam.sql` (o desde MySQL Workbench / phpMyAdmin). El script recrea la base `mozam`.
2. Backend: `cd backend`, `npm install`, revisar `.env` (usuario y clave de MySQL) y `npm start`.
3. Ollama: `ollama pull gemma3:4b` y dejar Ollama abierto.
4. Tienda: `cd frontend`, `npm install` y `npm start` → http://localhost:4200
5. Administración: `cd admin`, `npm install` y `npm start` → http://localhost:4201

## 6. La administración

Pensada para personas que no programan: lenguaje simple, botones grandes y confirmación antes de borrar.

- **Resumen:** ventas, pedidos, ticket promedio, ventas de los últimos 14 días, pedidos por estado, productos más pedidos y alertas de pedidos nuevos o productos con poco stock.
- **Productos:** buscar y filtrar; cambiar precio y stock directamente en la lista; marcar destacados; agregar y editar con foto subida desde la compu, colores y avisos; eliminar.
- **Pedidos:** filtrar por estado, buscar, confirmar, marcar como entregado, cancelar (el stock vuelve) y descargar la lista para Excel.
- **Asistente:** administrar lo que sabe el chatbot y probarlo.
- **Conversaciones:** lo que los clientes le preguntaron al asistente.
- **Usuarios (solo administradores):** crear, editar, desactivar y eliminar cuentas, con rol de administrador o editor.
- **Mi cuenta:** cambiar la propia contraseña.

El servidor decide los permisos: sin sesión no se puede modificar nada y solo un administrador gestiona usuarios.

## 7. Convenciones que sigue el agente

- Componentes standalone, `inject()` en lugar de constructor, plantillas con `@if` / `@for`.
- Estado con signals; sin suscripciones manuales en las vistas.
- Nombres de dominio en español (`producto`, `carrito`, `colores`) y de infraestructura en inglés cuando son términos del framework.
- Precios en bolivianos, siempre con el sufijo "Bs".
- En el backend: consultas parametrizadas (nunca se arma SQL con texto del usuario), validación de cada campo, precios y stock de los pedidos tomados de MySQL dentro de una transacción, no del navegador.
- Sin comentarios en el código.
- Las credenciales van en `backend/.env`, que no se sube a GitHub.

## 8. Decisiones de diseño

- **Tres aplicaciones separadas:** la tienda y la administración tienen públicos distintos; separarlas evita mostrar herramientas de edición a los clientes y permite cambiar una sin tocar la otra.
- **Paleta de la tienda:** fondo negro y rosa `#ff44a8` tomados del logo.
- **Administración clara:** menú lateral oscuro con el rosa de la marca y contenido claro, con mucho espacio y textos de ayuda.
- **Precio abajo a la derecha de cada foto**, igual que en el catálogo impreso.
- **Pedido por WhatsApp**, además de guardarse en MySQL: el pedido se registra, pero la conversación y el pago siguen por WhatsApp.
- **El servidor calcula el total y controla el stock:** el navegador manda solo producto, color y cantidad. Al registrar un pedido se descuenta el stock; al cancelarlo se devuelve.
- **Una sola talla:** el catálogo vende talla estándar S/M, así que no hay selector de talla.
- **Fotos:** las subidas desde la administración se guardan en `backend/uploads/` y las del catálogo original están en `public/images/products/` de cada aplicación.

## 9. Limitaciones y pendientes

- **Chatbot local:** depende de que Ollama corra en la misma compu que el backend.
- **Stock por producto:** no se controla por color.
- **Conversaciones:** la administración muestra los últimos 100 mensajes.
- **Sin pagos en línea** ni notificaciones automáticas de pedidos nuevos.
- **Producción:** antes de publicarlo hay que cambiar `JWT_SECRET`, la contraseña del administrador inicial y usar HTTPS.
- **Pruebas unitarias:** no se escribieron; la verificación fue funcional, de punta a punta.

## 10. Instrucciones para seguir trabajando con el agente

- No inventar productos, precios, tallas ni políticas; pedirlos a la dueña.
- El catálogo, el stock, los usuarios y el conocimiento del chatbot viven en MySQL. Los cambios estructurales o los datos iniciales se hacen en `backend/database/mozam.sql`.
- Entregar los archivos completos cuando se modifique código, no fragmentos.
- Correr `ng build` en `frontend/` y `admin/` y probar la API antes de dar un cambio por terminado.
- Siguientes pasos sugeridos: stock por color, notificación de pedidos nuevos, métricas del chatbot y pruebas unitarias.
