# El ciclo celular — presentación interactiva

Presentación web (HTML, CSS y JavaScript, sin dependencias) con portada, índice enlazado y una diapositiva por tema. En cada tema, los subtemas son botones que despliegan su información en el panel inferior (o a la derecha del submenú vertical cuando el tema no tiene concepto previo).

## Uso

Abrir `index.html` en el navegador. Navegación: botones, flechas del teclado o el índice (`#slide-N`).

## Estructura

- `js/content.js`: todo el texto y las rutas de imagen.
- `js/render.js`, `js/app.js`: renderizado y navegación.
- `css/style.css`: estilos.
- `img/`: figuras extraídas del documento de clase.
- `tests/`: pruebas Playwright (`playwright test`).
- `docs/plan.md`: plan de implementación.
