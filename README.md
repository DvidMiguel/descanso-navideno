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
- `seccion`: `airbnb`, `montana`, `playa`, `boqueron` u `hotel`.
- `etiqueta`: solo se usa en Airbnb (`Ciudad`, `Montaña`, `Playa`, `Boquerón`, `Otro`).
- `\n` dentro de `notas` es un salto de línea.

4. **Commit changes**. En 1 o 2 minutos la página se actualiza sola.

> Si el JSON queda mal escrito (una coma de más o de menos), la página mostrará
> "No pude cargar data/lugares.json". Puedes revisarlo pegándolo en https://jsonlint.com

## Qué se guarda en cada teléfono (v1)

Los favoritos ⭐, los lugares agregados con el botón "＋ Agregar opción", las fotos
extra y los lugares borrados se guardan **solo en ese navegador**, igual que en el
artefacto original. Compartir favoritos entre los dos y ordenarlos llega en la v2.
