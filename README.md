# 🎄 Nuestro descanso navideño

Página para elegir dónde pasar el descanso navideño. Funciona con **GitHub Pages**
(gratis, sin servidor) y está pensada para usarse en el teléfono.

## Estructura

```
index.html              ← la página (casi no hay que tocarla)
css/estilos.css         ← colores y diseño
js/app.js               ← la lógica
data/lugares.json       ← ⭐ AQUÍ SE AGREGAN LOS LUGARES
img/avatar/             ← fotos de ustedes dos (ella.jpg, yo.jpg)
img/lugares/<id>/       ← fotos de cada lugar (1.jpg, 2.jpg, …)
.nojekyll               ← le dice a GitHub Pages que sirva los archivos tal cual
```

## Cómo agregar un lugar nuevo

1. Sube sus fotos a una carpeta nueva, por ejemplo `img/lugares/cabana-ataco/`
   (en GitHub: **Add file → Upload files** y escribe la ruta de la carpeta).
2. Abre `data/lugares.json` y toca el lápiz ✏️ para editarlo.
3. Copia uno de los bloques `{ ... }` de la lista `"lugares"`, pégalo al final
   (pon una coma después del bloque anterior) y cambia los datos:

```json
{
  "id": "cabana-ataco",
  "seccion": "airbnb",
  "etiqueta": "Montaña",
  "nombre": "Cabaña en Ataco",
  "link": "https://www.airbnb.com/rooms/...",
  "precio": "$95 / noche",
  "fechas": "28→29",
  "notas": "Vista al volcán\nDesayuno incluido",
  "fotos": ["img/lugares/cabana-ataco/1.jpg", "img/lugares/cabana-ataco/2.jpg"]
}
```

- `id`: único, sin espacios ni tildes.
- `seccion`: `airbnb`, `montana` o `playa` (las que estén en `"secciones"`).
- `etiqueta`: solo se usa en Airbnb (`Ciudad`, `Montaña`, `Playa`, `Otro`).
- `"noDisponible": true` (opcional): el lugar sale en gris como no disponible.
- `\n` dentro de `notas` es un salto de línea.

4. **Commit changes**. En 1 o 2 minutos la página se actualiza sola.

> Si el JSON queda mal escrito (una coma de más o de menos), la página mostrará
> "No pude cargar data/lugares.json". Puedes revisarlo pegándolo en https://jsonlint.com

## Botones de cada tarjeta (v2)

| Botón | Qué hace |
|---|---|
| ✏️ | Editar nombre, precio, fechas, notas, link, sección y etiqueta |
| 🚫 / ✅ | Marcar como **no disponible** (se pone en gris y baja al final) o volver a activarlo |
| ☆ / ⭐ | Tu like. En **Favoritos** se ve quién le dio like a cada lugar |
| ☰ | (en Favoritos) arrastrar para ordenarlos del que más les gusta al que menos |
| 🗑️ | Ocultar el lugar para los dos |

Las ediciones hechas con ✏️ tienen prioridad sobre lo que diga `data/lugares.json`.

## Modo local vs. compartido

- **Modo local** (mientras `js/config.js` tenga `FIREBASE = null`): todo se guarda solo en
  el teléfono de cada uno.
- **Modo compartido** (con Firebase): likes, orden, ediciones, "no disponible", fotos y
  lugares agregados se ven en los dos teléfonos al instante. Para entrar se pide una
  **palabra secreta** (una vez por teléfono).

## Activar Firebase con palabra secreta (una sola vez, ~10 minutos, gratis)

1. Elijan su palabra secreta. Mejor 2 o 3 palabras (ej. `gatitos en ataco`).
   No importan mayúsculas ni espacios de más.
2. Abre `https://dvidmiguel.github.io/descanso-navideno/clave.html`, escribe la palabra,
   toca **Calcular** y **Copiar**. Eso es la *huella* (64 letras y números). La palabra
   nunca sale de tu teléfono.
3. Entra a https://console.firebase.google.com → **Crear proyecto** (nombre:
   `descanso-navideno`). Google Analytics no hace falta.
4. En la página del proyecto toca el ícono **`</>`** (Web) → apodo `web` → **Registrar app**
   (no marques Firebase Hosting). Copia el bloque `firebaseConfig = { ... }`.
5. En GitHub edita `js/config.js` y reemplaza `export const FIREBASE = null;` por
   `export const FIREBASE = { ...lo que copiaste... };` → Commit.
6. **Firestore Database** → Crear base de datos → modo **producción** → ubicación `nam5 (us-central)`.
7. En Firestore → pestaña **Reglas**, borra lo que haya, pega esto, cambia `PEGA_AQUI_LA_HUELLA`
   por la huella del paso 2 y toca **Publicar**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /espacios/{clave}/{document=**} {
      allow read, write: if clave == 'PEGA_AQUI_LA_HUELLA';
    }
  }
}
```

8. Abre la página, escribe la palabra secreta y elige quién eres. Los ⭐ que ya tenías en
   ese teléfono se pasan solos a la versión compartida.

> El `apiKey` de Firebase no es secreto: va en la página pública a propósito. Lo que protege
> los datos es la regla del paso 7: sin la palabra correcta no se puede leer ni escribir nada.
> Para cambiar la palabra: calcula la nueva huella y cámbiala en las reglas (los datos viejos
> quedan con la huella anterior).
