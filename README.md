# El ciclo celular — presentación interactiva

Presentación web (HTML, CSS y JavaScript, sin dependencias) con portada, índice enlazado y una diapositiva por tema. Cada tema usa dos columnas ~50/50: a la izquierda el concepto con la imagen debajo (o el menú vertical con la imagen debajo cuando el tema no tiene concepto); a la derecha los botones de subtemas y el panel con la información. Los pies de figura se ajustan al ancho de su imagen.

## Uso

Abrir `index.html` en el navegador. Navegación: botones, flechas del teclado o el índice (`#slide-N`).

## Estructura

- `js/content.js`: todo el texto y las rutas de imagen.
- `js/render.js`, `js/app.js`: renderizado y navegación.
- `css/style.css`: estilos.
- `fonts/`: Space Grotesk (títulos) y DM Sans (cuerpo), autoalojadas.
- `img/`: figuras extraídas del documento de clase.
- `tests/`: pruebas Playwright (`playwright test`).
- `docs/plan.md`: plan de implementación.
