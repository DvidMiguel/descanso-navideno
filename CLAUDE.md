# Contexto del proyecto (para Claude)

Sitio estático en **GitHub Pages** para que una pareja ("Ella" y "Yo") elija dónde pasar el
descanso navideño. Nació de un artefacto HTML de Claude y se convirtió en este proyecto.
Pensado **primero para móvil**. Todo el texto de la interfaz va en **español**.

- URL: https://dvidmiguel.github.io/descanso-navideno/
- Deploy: GitHub Pages desde `main` / raíz. Cada push a `main` se publica en ~1–2 min.
- Sin build, sin npm, sin frameworks: HTML + CSS + JS (módulo ES) a mano.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Cabecera con las fotos de los dos (gorros navideños en SVG), `nav`, `main`, `footer#pie` |
| `css/estilos.css` | Tema navideño (crema/rojo/verde; modo oscuro verde bosque), tarjetas, nieve animada |
| `js/app.js` | Toda la lógica (ver abajo) |
| `js/config.js` | `export const FIREBASE = {...}` (o `null` = modo local). La apiKey no es secreta |
| `js/vendor/Sortable.min.js` | SortableJS 1.15.2 local (los CDN pueden fallar) |
| `data/lugares.json` | **Datos**: título, subtítulo, secciones, etiquetas y lugares |
| `img/avatar/ella.jpg`, `yo.jpg` | Fotos de la cabecera y de los likes |
| `img/lugares/<id>/1.jpg…` | Fotos de cada lugar (la 1 es la portada) |
| `clave.html` | Calcula la "huella" (SHA-256) de la palabra secreta para pegarla en las reglas |
| `README.md` | Guía para el usuario (agregar lugares, activar Firebase) |

## Modelo de datos

`data/lugares.json` → `{ titulo, subtitulo, secciones:[{id,icono,nombre}], etiquetas:[...], lugares:[...] }`

Cada lugar: `id` (único, sin espacios ni tildes), `seccion` (id de una sección), `etiqueta`
(solo se usa en la sección `airbnb`), `nombre`, `link`, `precio`, `fechas`, `notas` (`\n` = salto
de línea), `fotos` (rutas), y opcional `noDisponible: true`.

Encima del JSON, `app.js` aplica un estado compartido `S`:
- `cambios/{id}` → campos editados con ✏️, `noDisponible`, `oculto` (borrar), `etiqueta`. **Tienen prioridad sobre el JSON.**
- `propios/{id}` → lugares agregados desde el formulario del teléfono.
- `fotos/{auto}` → `{lugar, data(base64 640px), t}` fotos extra subidas desde el teléfono.
- `compartido/favoritos` → `{ likes: {id: {ella:bool, yo:bool}}, orden: [ids] }`.

## Almacenamiento (adaptador `store` en app.js)

- **Modo local** (`FIREBASE = null`): todo en `localStorage` (clave `KEY`).
- **Modo compartido** (Firebase Firestore, SDK 10.12.2 desde gstatic, import dinámico):
  - Acceso con **palabra secreta**, sin login de Google. Se guarda solo la huella
    `SHA-256("descanso-navideno:" + palabra.trim().toLowerCase())` en `localStorage`.
  - Los datos viven en `espacios/<huella>/...`. Las reglas de Firestore solo permiten
    `espacios/{clave}/{document=**}` si `clave == '<huella>'` (ver README).
  - `onSnapshot` en tiempo real; `renderSoon()` no redibuja mientras hay un formulario o
    diálogo abierto, o mientras se arrastra (`pendiente` → `alTerminar()`).
- "¿Quién eres?" (Ella/Yo) se guarda por dispositivo en `KEY_QUIEN`.
- `migrarV1()` pasa favoritos de la v1 (solo localStorage) una sola vez.

**Ojo**: todo lo que esté en `dvidmiguel.github.io` comparte el mismo `localStorage`. Las claves de
este proyecto son `descanso-navidad-gh-v2`, `descanso-navidad-gh-v1`, `descanso-navidad-quien` y
`descanso-navidad-clave`, y la sal de la huella es `"descanso-navideno:"` (en `app.js` **y** `clave.html`).
Un proyecto nuevo en el mismo usuario de GitHub **debe usar otras**.

Proyecto derivado: `DvidMiguel/gavsc-convivio` (7 personas, solo Airbnb, presupuesto). Usa el mismo
proyecto de Firebase con otra palabra secreta; sus claves salen de `APP = "gavsc-convivio"`.

## Interfaz

- Pestañas = secciones del JSON + ⭐ Favoritos. La pestaña actual va en el `#hash` de la URL.
- Tarjeta: galería deslizable (contador 1/N, "＋ Foto"), chips (🚫 no disponible, 🏷️ etiqueta,
  📅 fechas, 💰 precio), "Le gusta a" con las fotitos, notas y botones:
  Ver sitio · 🏷️ (solo airbnb, rota etiqueta) · ✏️ editar (diálogo) · 🚫/✅ · ☆/⭐ (like propio) · 🗑️.
- Los no disponibles van en gris y al final de su sección.
- Favoritos: lista **compacta** (`filaFav`) numerada, 🏆 al primero, ordenable arrastrando ☰
  (Sortable con `handle: ".asa"`, `forceFallback: true`). El orden se guarda en `S.fav.orden`.
- Formulario "＋ Agregar opción" en cada sección (no en Favoritos).

## Cómo agrega Claude un lugar nuevo (flujo habitual)

El usuario manda: link, sección, precio, fechas, nombre (a veces) y capturas de las fotos.
1. `git pull` en el clon del repo.
2. Fotos: vienen como capturas con **bordes blancos/negros y esquinas redondeadas**. Recortar
   buscando el primer píxel no blanco sobre la línea media (horizontal y vertical), luego recortar
   un 5 % extra por lado para quitar las esquinas, `thumbnail((1000,1000))`, JPEG calidad 82,
   guardar en `img/lugares/<id>/1.jpg…` en el orden pedido (la 1 = portada).
3. Agregar el lugar al final de `lugares` en `data/lugares.json` (`ensure_ascii=False, indent=2`).
   - Notas: describir solo lo que se ve en las fotos o lo que dijo el usuario (no se puede abrir Airbnb
     desde el entorno) y cerrar con "Confirmar disponibilidad y precio final en Airbnb."
   - Link: quitar parámetros de rastreo y poner `check_in`/`check_out` de la noche elegida (diciembre
     2026) y `guests=2&adults=2`.
4. Probar con Playwright en viewport de móvil (servidor local, `config.js` forzado a `null`).
5. Commit en español ("Agregar <nombre> (<sección>, <fechas>, $<precio>)") y push a `main`.

## Decisiones del usuario

- Fechas válidas: **29→30 y 30→31 de diciembre** (el 28 ya no sirve).
- Se quitaron las secciones Hotel SS y Boquerón. Secciones actuales: Airbnb, Montaña, Playa.
- Decameron Salinitas está marcado `noDisponible`.
- Prefiere palabra secreta antes que login con Google. Nunca pedir ni escribir la palabra ni la huella.
