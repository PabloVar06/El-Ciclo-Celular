# Rediseño del layout de la presentación — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganizar las diapositivas de tema en dos columnas ~50/50: columna izquierda con concepto (o menú) e imagen debajo; columna derecha con menú + panel informativo; y que el pie de figura se ajuste al ancho de la imagen.

**Architecture:** Solo cambian `js/render.js` (estructura DOM de los temas) y `css/style.css` (grid de dos columnas, figcaption). `content.js` y `app.js` no se tocan. Cada cambio de layout se guía por pruebas de geometría (bounding boxes) en Playwright.

**Tech Stack:** HTML/CSS/JS sin dependencias; Playwright (`playwright test --trace off`).

**Spec:** Notas del usuario (2026-12-20), interpretadas así (nota 1 era ambigua: decía "izquierdo" dos veces; se lee coherente con las notas 2 y 4):
1. Concepto en la columna **izquierda**; menú interactivo + panel informativo en la columna **derecha**.
2. Temas con concepto: imagen **debajo del concepto**. Temas sin concepto: menú vertical a la izquierda e imagen **debajo del menú**; el panel ocupa la columna derecha.
3. El pie de figura (`figcaption`) hace *wrap* al ancho de su imagen.
4. Las dos columnas guardan relación casi 50/50.

## Global Constraints

- Hashes `#slide-N`, `content.js` y `app.js` no cambian; las 15 pruebas actuales siguen pasando salvo las dos de layout que esta tarea reemplaza (`layout sin concepto…`, `layout con concepto…`).
- Viewport de referencia 1280×720; también 1024×600. Todo el contenido de tema (concepto, imagen, menú, panel) debe caber sin scroll de página (alto útil = viewport − 52 px de la barra inferior); el desborde va dentro del panel o del concepto (`overflow-y:auto`).
- "Casi 50/50": el ancho de cada columna entre 45 % y 55 % del ancho útil.
- Bajo 900 px: una columna, en el orden título → concepto/menú → imagen → panel.
- Sin dependencias nuevas; selectores existentes (`.slide`, `.slide--no-concept`, `.submenu`, `button.sub`, `.panel`, `aside.concept`, `figure.slide-img`) se conservan.

## Review Focus

- Concepto largo (diapositiva Integración, ~350 caracteres) + imagen: no debe empujar el panel fuera de pantalla; el concepto o la imagen se reducen/scrollean.
- Tabla de ciclinas–CDK en el panel ahora de media pantalla: debe quedar dentro del panel (sin scroll horizontal de página).
- Imagen rota en la nueva columna: el texto alternativo no desborda ni deforma el grid.
- Pie de figura sin imagen (no existe) o muy corto: no debe crear espacio vacío ni ancho cero.
- Diapositiva sin concepto con menú de 3 botones largos (Interfase): el menú y la imagen caben juntos en la columna izquierda a 1280×720 y a 1024×600.

---

## File Structure

| Archivo | Cambio |
|---|---|
| `js/render.js` | `renderSlide` (rama `topic`): nueva estructura DOM de dos columnas. |
| `css/style.css` | Grid 50/50, figura/figcaption, responsive. |
| `tests/deck.spec.js` | Reemplaza 2 pruebas de layout, añade geometría de columnas, imagen y figcaption. |

## Estructura DOM nueva (contrato compartido por las tareas)

Con concepto:
`section.slide.slide--topic` › `h2.slide-title` · `div.col-left` › (`aside.concept`, `figure.slide-img`) · `div.col-right` › (`nav.submenu`, `div.panel`)

Sin concepto (`.slide--no-concept`):
`section.slide.slide--topic.slide--no-concept` › `h2.slide-title` · `div.col-left` › (`nav.submenu`, `figure.slide-img`) · `div.col-right` › (`div.panel`)

`selectSubtopic` y `app.js` siguen funcionando porque buscan `button.sub` y `.panel` dentro de `.slide`.

---

### Task 1: Dos columnas 50/50 en temas con concepto

**Files:**
- Modify: `js/render.js`, `css/style.css`
- Test: `tests/deck.spec.js` (reemplazar `layout con concepto: submenú sobre el panel y a la izquierda del concepto`)

**Interfaces:**
- Produces: contenedores `div.col-left` y `div.col-right` (los usa también la Task 2).

- [ ] **Step 1: Escribir las pruebas (RED)** — reemplazar la prueba antigua por:
  - `con concepto: concepto a la izquierda, menú y panel a la derecha, columnas 50/50` (1280×720, `#/4`): `concept.x + concept.width <= menu.x`; `menu.y + menu.height <= panel.y + 1`; `colLeft.width / (colLeft.width + colRight.width)` entre 0.45 y 0.55; los 5 `button.sub` en una sola fila (conjunto de `y` redondeadas de tamaño 1 o 2 si hace wrap en la mitad de ancho — se acepta ≤ 2 filas).
  - `con concepto: la imagen va debajo del concepto`: `figure.y >= concept.y + concept.height - 1` y `figure.x < menu.x`.
  - `temas con concepto caben sin scroll de página` (1280×720 y 1024×600, hashes `#/2`, `#/4`, `#/5`, `#/6`, `#/7`): `bottom` de `.panel`, `figure.slide-img` y `aside.concept` ≤ `innerHeight − 52`.
- [ ] **Step 2: Ejecutar** `playwright test -g "con concepto|caben" --trace off` → FAIL (los contenedores `col-left`/`col-right` no existen).
- [ ] **Step 3: Implementar en `renderSlide`** (rama con concepto): `root.append(colLeft, colRight)` con `colLeft = [aside.concept, figure?]` y `colRight = [menu, panel]`, según el contrato DOM.
- [ ] **Step 4: Implementar CSS**: `.slide--topic` pasa a `grid-template-columns: minmax(0,1fr) minmax(0,1fr)`, filas `auto minmax(0,1fr)`, áreas `"title title" "left right"`; `.col-left` en columna flex (concepto `flex: 0 1 auto; overflow-y:auto; max-height:40%`, figura debajo `flex:1 1 0; min-height:0`, `img{max-height:100%}`); `.col-right` en columna flex (`.submenu` arriba, `.panel` `flex:1; min-height:0; overflow-y:auto`). Eliminar las reglas `.left` y `grid-template-areas` anteriores.
- [ ] **Step 5: Ejecutar la suite completa** `playwright test --trace off` → todo PASS salvo `layout sin concepto…` si cambió; si falla solo esa, es esperado y lo cubre la Task 2.
- [ ] **Step 6: Commit** — `git add -A && git commit -m "two-column 50/50 layout for topics with concept"`

### Task 2: Dos columnas en temas sin concepto

**Files:**
- Modify: `js/render.js`, `css/style.css`
- Test: `tests/deck.spec.js` (reemplazar `layout sin concepto: submenú vertical a la izquierda del panel`)

**Consumes:** `div.col-left`, `div.col-right` de la Task 1.

- [ ] **Step 1: Escribir las pruebas (RED)**, `#/3` a 1280×720 y 1024×600:
  - `sin concepto: menú vertical y la imagen debajo, panel a la derecha 50/50`: tres `button.sub` apilados (cada `y` mayor que la anterior); `figure.y >= submenu.y + submenu.height - 1`; `figure.x + figure.width <= panel.x + 1`; ancho de `.col-left` entre 45 % y 55 % del total de las dos columnas.
  - `sin concepto: todo cabe en pantalla`: `bottom` de `figure.slide-img` y `.panel` ≤ `innerHeight − 52`.
- [ ] **Step 2: Ejecutar** `playwright test -g "sin concepto" --trace off` → FAIL (la imagen sigue dentro del panel-area, a la derecha).
- [ ] **Step 3: Implementar en `renderSlide`** (rama sin concepto): `colLeft = [menu, figure?]`, `colRight = [panel]`; quitar `div.panel-area`.
- [ ] **Step 4: CSS**: `.slide--no-concept .col-left` columna flex con el menú vertical (`.sub` ancho completo, `font-size:1.05rem`) y la figura debajo (`flex:1 1 0; min-height:0`); eliminar las reglas `.panel-area` y la columna fija de 280 px.
- [ ] **Step 5: Ejecutar la suite completa** → todo PASS (incluida la prueba `responsive: …800px`, que debe seguir verde con el nuevo DOM; si falla, ajustar el `@media (max-width: 900px)` a una columna con el orden del contrato).
- [ ] **Step 6: Commit** — `git commit -am "two-column layout for topics without concept"`

### Task 3: Pie de figura con el ancho de la imagen

**Files:**
- Modify: `css/style.css`
- Test: `tests/deck.spec.js`

- [ ] **Step 1: Escribir las pruebas (RED)**:
  - `el pie de figura no es más ancho que su imagen` para `#/2`, `#/4`, `#/5`, `#/6`, `#/7` (1280×720): `figcaption.width <= img.width + 1` (cargar la imagen antes: `await img.evaluate(i => i.decode())`).
  - `el pie largo hace wrap`: en `#/4` el `figcaption` tiene alto > 1.5 × `line-height` calculado.
- [ ] **Step 2: Ejecutar** `playwright test -g "pie" --trace off` → FAIL (la figura ocupa todo el ancho de la columna).
- [ ] **Step 3: CSS** `figure.slide-img` pasa a `display:flex; flex-direction:column; align-items:center; width:fit-content; max-width:100%; margin:0` y `figcaption{ width:0; min-width:100%; text-align:center }` (el ancho lo define la imagen; el pie se ajusta a él).
- [ ] **Step 4: Ejecutar la suite completa** → todo PASS.
- [ ] **Step 5: Revisar capturas** de `#/3`, `#/4`, `#/5`, `#/6`, `#/7` a 1280×720 y a 800×900 (deviceScaleFactor 1) y confirmar: imagen debajo del concepto/menú, columnas parejas, pie ajustado a la imagen.
- [ ] **Step 6: Commit** — `git commit -am "figcaption wraps to image width"`

### Task 4: Documentación y entrega

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** Actualizar la descripción del README al nuevo layout (una frase).
- [ ] **Step 2:** `playwright test --trace off` → todo PASS (Expected: `N passed`, 0 failed).
- [ ] **Step 3:** `git push -u origin claude/rediseno-layout` (rama). Fusionar a `main` solo con confirmación del usuario, porque GitHub Pages se publica desde `main`.
- [ ] **Step 4: Commit** — `git commit -am "update readme for new layout"`

---

## Self-review

- **Cobertura:** nota 1 → Tasks 1–2 (columnas izquierda/derecha); nota 2 → Tasks 1–2 (imagen debajo); nota 3 → Task 3; nota 4 → pruebas de proporción 0.45–0.55 en Tasks 1–2. ✔
- **Consistencia:** `col-left`/`col-right` definidos en Task 1 y consumidos en Task 2; el contrato DOM es el mismo en ambas. ✔
- **Supuesto a confirmar:** la nota 1 se interpretó como concepto (y menú, cuando no hay concepto) a la izquierda y menú + panel a la derecha en temas con concepto; si se quería otra cosa (p. ej. menú también a la izquierda, bajo el concepto), cambia solo el contrato DOM y las pruebas de la Task 1.
