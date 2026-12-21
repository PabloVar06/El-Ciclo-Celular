# El ciclo celular — presentación interactiva

Presentación web (HTML, CSS y JavaScript, sin dependencias) con portada, índice enlazado y una diapositiva por tema. Cada tema usa dos columnas ~50/50: a la izquierda el concepto con la imagen debajo (o el menú vertical con la imagen debajo cuando el tema no tiene concepto); a la derecha los botones de subtemas y el panel con la información. Los pies de figura se ajustan al ancho de su imagen.

## Uso

Abrir `index.html` en el navegador. Navegación: botones, flechas del teclado o el índice (`#slide-N`).

## Funciones

- **Portada:** ciclo celular animado; cada fase (G1, S, G2, M, G0) es un enlace a su diapositiva y subtema.
- **Rutas:** `#slide-N` y `#slide-N-subtema` (por ejemplo `#slide-3-g2`).
- **Teclado:** ←/→ cambian de diapositiva; dentro del submenú, ←/→ o ↑/↓ cambian de subtema, `Inicio`/`Fin` saltan al primero/último, `Esc` cierra definiciones.
- **Progreso:** barra, puntos, marcas ✓ y avance en el índice; se guarda en el navegador (`localStorage`) y se puede reiniciar.
- **Movimiento:** transiciones y efectos se desactivan con `prefers-reduced-motion`.

## Estructura

- `img/`: figuras extraídas del documento de clase.
- `tests/`: pruebas Playwright (`playwright test`).
- `docs/plan.md`: plan de implementación.
