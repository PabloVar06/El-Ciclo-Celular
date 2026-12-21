# Interactividad y pulido visual — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir a la presentación: ciclo celular animado y clicable en la portada, indicadores de progreso, transiciones y efectos en botones, cambio de panel más visual, flechas del teclado en el submenú y términos del glosario resaltados que muestran su definición al hacer clic.

**Architecture:** Cuatro módulos pequeños nuevos (`js/progress.js`, `js/glossary.js`, `js/cycle.js` y su CSS) se enchufan a `render.js`/`app.js` por funciones con firma fija. Las rutas amplían `#slide-N` a `#slide-N-<subtema>` para poder enlazar desde el ciclo. Todo con scripts clásicos, sin dependencias; todo movimiento respeta `prefers-reduced-motion`.

**Tech Stack:** HTML/CSS/JS plano, SVG inline, `localStorage` (con `try/catch`), Playwright.

**Spec:** Mensaje del usuario (2026-12-20) tras revisar capturas de la presentación HHMI "El ciclo celular eucarionte y el cáncer" (ciclo central con fases en colores: G1 violeta, S amarillo, G2 naranja, M azul, G0 lavanda; las demás fases se atenúan al elegir una). Alcance pedido: (1) ciclo animado y clicable en la portada; (2) indicadores de progreso; (3) pulido visual: transiciones entre diapositivas, efectos en botones y cambio de panel informativo más visual; (4) flechas del teclado en el submenú; (5) glosario: palabra resaltada que al hacer clic ofrece su concepto.

## Global Constraints

- Las 23 pruebas actuales siguen pasando, salvo `teclado: flechas navegan, pero no desde un botón del submenú`, que se actualiza en la Task 1 (ahora las flechas en el submenú cambian de subtema, y siguen sin cambiar de diapositiva).
- Rutas: solo hashes simples, letras minúsculas, dígitos y guiones: `#slide-N` o `#slide-N-<idSubtema>` (los ids de subtema ya cumplen esto: `g0`, `intra-s`, `p53-p21`…).
- Colores de fase (texto blanco legible, contraste ≥ 4.5:1 en botones): G1 `#7c3aed`, S `#a16207`, G2 `#c2410c`, M `#0369a1`, G0 `#6d6a9c`; versiones claras para el SVG de la portada: G1 `#a78bfa`, S `#facc15`, G2 `#fb923c`, M `#38bdf8`, G0 `#c4b5fd`.
- `localStorage` clave única `ciclo-celular:progress:v1`; si falla (modo privado, iframe) la app funciona igual sin guardar.
- Con `prefers-reduced-motion: reduce` no hay animaciones ni transiciones (cambios instantáneos).
- Sin librerías externas; las fuentes siguen siendo las locales de `fonts/`.
- Texto de la interfaz en español.

## Review Focus

- `localStorage` bloqueado o con JSON corrupto: la presentación carga y funciona; no hay error en consola.
- Resaltado de glosario no debe romper el HTML de los paneles (tablas, enlaces de la bibliografía, `<strong>`): se hace sobre nodos de texto, nunca sobre `innerHTML`, y se omite dentro de `a`, `button`, `th`, `h1–h3` y de la propia diapositiva de glosario.
- Ventana emergente de definición cerca del borde (término al final de una línea o en el borde derecho): debe quedar dentro del viewport; `Esc` la cierra y devuelve el foco al término; cambiar de subtema o de diapositiva la cierra.
- Enlace profundo a un subtema inexistente (`#slide-3-xyz`) → muestra el primer subtema, sin error.
- Flechas en el submenú: en el menú vertical (sin concepto) funcionan ↑/↓; en el horizontal ←/→; `Inicio`/`Fin` saltan al primero/último; las flechas no deben cambiar de diapositiva mientras el foco esté en un botón de subtema.
- Portada en 800 px y en 1024×600: el SVG del ciclo escala y no empuja el botón "Comenzar" fuera de pantalla; con `prefers-reduced-motion` el ciclo se ve completo y estático.

---

## File Structure

| Archivo | Responsabilidad |
|---|---|
| `js/content.js` | Añade `GLOSSARY` (términos con patrón y definición) y `color` opcional en subtemas; la diapositiva de glosario se genera desde `GLOSSARY`. |
| `js/progress.js` (nuevo) | Almacén de progreso con `localStorage`. |
| `js/glossary.js` (nuevo) | `highlightTerms` y ventana emergente de definición. |
| `js/cycle.js` (nuevo) | `buildCycle()`: SVG animado y clicable. |
| `js/render.js` | Usa los módulos nuevos; marca subtemas vistos; roving tabindex; animación de panel. |
| `js/app.js` | Ruta `#slide-N-sub`, dirección de transición, barra y puntos de progreso. |
| `css/style.css` | Transiciones, efectos de botones, indicadores, glosario, portada. |
| `index.html` | Barra de progreso, puntos, orden de `<script>`: content, progress, glossary, cycle, render, app. |
| `tests/deck.spec.js` | Pruebas nuevas por tarea. |

## Contratos compartidos (firmas que usan varias tareas)

- `parseHash(hash: string): { n: number, sub: string | null }` en `app.js`. Hash inválido → `{n:0, sub:null}`. `#slide-3-g2` → `{n:3, sub:'g2'}`.
- `goTo(n: number, subId?: string): void` en `app.js`: escribe `#slide-n` o `#slide-n-subId`.
- `renderSlide(slide: Slide, index: number, subId?: string | null): HTMLElement` en `render.js`: selecciona `subId` si existe en la diapositiva; si no, el primero.
- `selectSubtopic(slideEl: HTMLElement, subId: string): void` (ya existe): además marca el subtema como visto, aplica glosario y dispara la animación de panel.
- `Progress.markSlide(id: string): void`, `Progress.markSub(slideId: string, subId: string): void`, `Progress.subsSeen(slideId: string): number`, `Progress.slideSeen(id: string): boolean`, `Progress.reset(): void` (objeto global `Progress`).
- `highlightTerms(root: HTMLElement): void` y `closeTermPopover(): void` (globales, `glossary.js`).
- `buildCycle(): SVGSVGElement` (global, `cycle.js`).
- Atributos de DOM que usan las pruebas: `.sub.is-seen` (subtema visto), `a.toc-link[data-progress]` (texto `2/4` o `✓`), `#progress-bar`, `#progress-dots button[data-n]`, `button.term[data-term]`, `#term-pop[role=dialog]`, `svg.cycle a[data-phase]`, `.panel[data-dir]` (`next` | `prev`), `.slide[data-dir]` (`next` | `prev`).

---

### Task 1: Rutas con subtema y flechas en el submenú

**Files:**
- Modify: `js/app.js`, `js/render.js`
- Test: `tests/deck.spec.js`

**Interfaces:**
- Produces: `parseHash`, `goTo(n, subId?)`, `renderSlide(slide, index, subId?)`, roving tabindex en `.sub`.

- [ ] **Step 1: Escribir las pruebas (RED)**:
  - `ruta con subtema`: abrir `#slide-3-g2` → `button.sub[aria-selected=true]` contiene "G2" y el `.panel` contiene "tubulina".
  - `subtema inexistente cae en el primero`: `#slide-3-xyz` → primer botón seleccionado, sin errores de consola.
  - `ruta con subtema compuesto`: `#slide-6-p53-p21` selecciona "p53 y p21".
  - `flechas en menú horizontal`: en `#slide-4` (Fase M), foco en el primer `.sub`, `ArrowRight` selecciona "Metafase" y mueve el foco allí; `End` → "Citocinesis"; `Home` → "Profase"; `ArrowLeft` en el primero no sale del menú (se queda o da la vuelta al último — decisión: **da la vuelta**).
  - `flechas en menú vertical`: en `#slide-3` `ArrowDown` pasa de G1 a S; `ArrowUp` vuelve.
  - Actualizar `teclado: flechas navegan, pero no desde un botón del submenú`: con foco en un `.sub`, `ArrowRight` NO cambia `location.hash` de diapositiva (el hash puede pasar a incluir subtema; comparar solo la parte `slide-N`).
  - `un solo botón con tabindex 0` por submenú (roving tabindex).
- [ ] **Step 2: Ejecutar** `playwright test -g "ruta|flechas|tabindex|teclado" --trace off` → FAIL.
- [ ] **Step 3: Implementar** `parseHash`/`goTo` con el contrato y cambiar `show()` para pasar `sub` a `renderSlide`. En `render.js`, el keydown de `nav.submenu` (delegado en el propio `nav`): `ArrowRight/ArrowDown` siguiente, `ArrowLeft/ArrowUp` anterior (con vuelta), `Home/End`; selecciona, enfoca y llama `e.stopPropagation()` para que no llegue al manejador global. Al seleccionar un subtema se actualiza el hash con `history.replaceState` a `#slide-N-sub` (sin disparar `hashchange`).
- [ ] **Step 4: Ejecutar la suite completa** → PASS (Expected: `N passed`, 0 failed).
- [ ] **Step 5: Commit** — `git add -A && git commit -m "deep links to subtopics and arrow keys in submenu"`

### Task 2: Indicadores de progreso

**Files:**
- Create: `js/progress.js`
- Modify: `index.html`, `js/app.js`, `js/render.js`, `css/style.css`
- Test: `tests/deck.spec.js`

**Interfaces:**
- Produces: objeto `Progress` (firmas de «Contratos»).
- Consumes: `selectSubtopic`, `show()` de la Task 1.

- [ ] **Step 1: Escribir las pruebas (RED)**:
  - `barra de progreso refleja la posición`: en `#slide-0` `#progress-bar` tiene `aria-valuenow=1`; en `#slide-9` `=10` (rol `progressbar`, `aria-valuemax=10`) y su ancho crece.
  - `puntos de progreso`: 10 `#progress-dots button`; la actual tiene `aria-current=true`; una visitada tiene clase `is-seen`; clic en el punto 5 navega a `#slide-4`.
  - `subtemas vistos se marcan`: en `#slide-5` clic en "Intra-S" → ese botón y el primero tienen `.is-seen`; los otros no.
  - `índice muestra avance`: tras ver 2 de 4 subtemas de Puntos de control, el enlace del índice a ese tema tiene `data-progress="2/4"`; tras ver los 4, `✓`.
  - `el progreso persiste al recargar` (`localStorage`).
  - `reiniciar progreso` (botón en el índice) borra marcas y `localStorage`.
  - `sin localStorage`: con `Storage.prototype.setItem` lanzando error (inyectado con `addInitScript`) la app carga y navega sin errores de consola.
  - `JSON corrupto` en la clave → la app carga como si estuviera vacío.
- [ ] **Step 2: Ejecutar** `playwright test -g "progreso|subtemas vistos|índice muestra|persiste|reiniciar|localStorage|corrupto" --trace off` → FAIL.
- [ ] **Step 3: Implementar `progress.js`** con el estado `{ slides:{id:true}, subs:{slideId:{subId:true}} }`, lectura tolerante (cualquier error → estado vacío) y escritura en `try/catch`.
- [ ] **Step 4: Integrar**: `show()` llama `Progress.markSlide`; `selectSubtopic` llama `Progress.markSub`; `render.js` añade `.is-seen` a los botones y el enlace del índice recibe `data-progress` y el botón "Reiniciar progreso"; `app.js` actualiza `#progress-bar` y `#progress-dots` en cada `show()`. Marcar todos los subtemas vistos en una diapositiva marca también su punto como completo.
- [ ] **Step 5: CSS**: barra fina superior con relleno animado; puntos de 10 px con anillo en el actual; check pequeño (`✓`) en `.sub.is-seen`; insignia del índice a la derecha de cada enlace.
- [ ] **Step 6: Ejecutar la suite completa** → PASS. **Step 7: Commit** — `git commit -am "progress indicators"`

### Task 3: Glosario con términos resaltados

**Files:**
- Create: `js/glossary.js`
- Modify: `js/content.js`, `js/render.js`, `index.html`, `css/style.css`
- Test: `tests/deck.spec.js`

**Interfaces:**
- Produces: `GLOSSARY: { key:string, label:string, re:string, def:string }[]` (8 términos), `highlightTerms`, `closeTermPopover`.
- Consumes: `selectSubtopic` (aplica `highlightTerms` al `.panel` tras cambiar el HTML) y `renderSlide` (también al `aside.concept`).

Términos y patrones (definiciones: las del glosario actual): `adn` → `\bADN\b`; `cromatidas` → `[Cc]romátidas? hermanas?`; `cinetocoro` → `[Cc]inetocoros?`; `cdk` → `\bCDKs?\b`; `cki` → `\bCKIs?\b`; `mpf` → `\bMPF\b`; `aneuploidia` → `[Aa]neuploidía`; `apoptosis` → `[Aa]poptosis`.

- [ ] **Step 1: Escribir las pruebas (RED)**:
  - `términos resaltados`: en `#slide-3` (Fase G1) existe `button.term[data-term=adn]`; en `#slide-4-citocinesis`… (Fase M, citocinesis) no hay términos rotos: el texto visible del `.panel` es idéntico al texto original sin resaltar (`innerText` igual al de `html` sin etiquetas).
  - `clic abre la definición`: clic en el término "cinetocoros" (Metafase, `#slide-4-metafase`) muestra `#term-pop` con "Estructura proteica del cromosoma" y el título "Cinetocoro".
  - `Esc cierra y devuelve el foco` al botón del término.
  - `clic fuera cierra`; `abrir otro término reemplaza el anterior` (solo un `#term-pop`).
  - `cambiar de subtema o diapositiva cierra la definición`.
  - `la ventana queda dentro del viewport` con un término en el borde (1024×600, comprobar `bounding box` ⊂ viewport).
  - `no se resalta dentro de enlaces, tablas de encabezado ni glosario`: en `#slide-9` (bibliografía) y `#slide-8` (glosario) no existe `button.term`; en la tabla de Ciclinas–CDK (`#slide-6`) el `th` no contiene `button.term`.
  - `glosario generado desde GLOSSARY`: la tabla de `#slide-8` tiene 8 filas y sus textos coinciden con `GLOSSARY`.
- [ ] **Step 2: Ejecutar** `playwright test -g "término|glosario|definición" --trace off` → FAIL.
- [ ] **Step 3: Implementar `highlightTerms(root)`**: recorre nodos de texto con `TreeWalker`, ignora ancestros `a, button, th, h1, h2, h3, .term`, y reemplaza coincidencias por `<button class="term" type="button" data-term="key">texto</button>`. Se usa un solo regex con todas las alternativas para no resaltar dos veces. Ventana `#term-pop` (`role=dialog`, título + definición + botón de cierre) posicionada con `getBoundingClientRect` del término y ajustada a los bordes.
- [ ] **Step 4: Mover las definiciones** de la diapositiva de glosario a `GLOSSARY` y generar la tabla desde ahí (una sola fuente).
- [ ] **Step 5: CSS**: `button.term` con subrayado punteado en color acento, fondo suave al pasar el cursor y foco visible; ventana con sombra, flecha y animación breve.
- [ ] **Step 6: Ejecutar la suite completa** → PASS. **Step 7: Commit** — `git commit -am "clickable glossary terms"`

### Task 4: Ciclo animado y clicable en la portada

**Files:**
- Create: `js/cycle.js`
- Modify: `js/render.js` (portada), `index.html`, `css/style.css`
- Test: `tests/deck.spec.js`

**Interfaces:**
- Produces: `buildCycle(): SVGSVGElement` con clase `cycle`; cinco enlaces `a[data-phase]` con `data-phase` ∈ `g1|s|g2|m|g0` y `href` respectivos: `#slide-3-g1`, `#slide-3-s`, `#slide-3-g2`, `#slide-4`, `#slide-2-g0`.
- Consumes: rutas con subtema (Task 1) y colores de fase (Global Constraints).

- [ ] **Step 1: Escribir las pruebas (RED)** en `#slide-0`:
  - `el ciclo tiene 5 fases enlazadas` con los `href` indicados y `aria-label` en español ("Fase G1: …").
  - `clic en G2 abre Interfase con G2 seleccionado`: `location.hash === '#slide-3-g2'` y el botón "Fase G2" seleccionado.
  - `clic en M abre Fase M`; `clic en G0 abre Concepto con "G0" seleccionado`.
  - `al pasar el cursor por una fase se muestra su nombre y descripción` en el centro del ciclo (`.cycle-center` cambia de "Fases del ciclo celular" al texto de la fase) y las demás fases quedan atenuadas (`.cycle[data-active]` presente); al salir, vuelve.
  - `accesible por teclado`: Tab recorre las 5 fases y `Enter` navega.
  - `animación de entrada`: justo tras cargar, `svg.cycle` tiene clase `is-animating`; con `emulateMedia({reducedMotion:'reduce'})` no la tiene y las 5 fases son visibles de inmediato.
  - `layout portada` a 1280×720, 1024×600 y 800×900: el SVG y el botón "Comenzar" están dentro del viewport (`bottom ≤ innerHeight − 52`) y el SVG tiene ancho ≥ 280 px.
  - `se conserva` `portada: título y botón Comenzar`.
- [ ] **Step 2: Ejecutar** `playwright test -g "ciclo|portada" --trace off` → FAIL.
- [ ] **Step 3: Implementar `buildCycle`**: SVG 0 0 520 520; anillo de cuatro arcos (proporciones didácticas G1 40 %, S 25 %, G2 20 %, M 15 %) más una flecha G0 saliendo de G1; etiquetas en el arco; centro con título y descripción. Entrada: arcos que se dibujan en secuencia (`stroke-dashoffset`) y luego una pequeña "célula" que recorre el anillo (`animateMotion` o `offset-path`), pausada con `prefers-reduced-motion`. Hover/foco: fase elegida escala y brilla, las demás bajan a 35 % de opacidad.
- [ ] **Step 4: Portada** en `render.js`: columna izquierda título + subtítulo + "Comenzar"; derecha `buildCycle()`; bajo 900 px una columna con el ciclo debajo del texto.
- [ ] **Step 5: Ejecutar la suite completa** → PASS. **Step 6: Capturas** de portada a 1280×720 y 800×900 y revisión visual. **Step 7: Commit** — `git commit -am "animated clickable cycle on cover"`

### Task 5: Transiciones, efectos de botones y cambio de panel

**Files:**
- Modify: `js/app.js`, `js/render.js`, `js/content.js`, `css/style.css`
- Test: `tests/deck.spec.js`

**Interfaces:**
- Consumes: `show()` (Task 1), `selectSubtopic`.
- Produces: atributos `.slide[data-dir]` y `.panel[data-dir]`; variable CSS `--phase` por subtema.

- [ ] **Step 1: Escribir las pruebas (RED)**:
  - `la diapositiva entra con dirección`: tras ir de `#slide-2` a `#slide-3`, `.slide[data-dir=next]`; al volver, `prev`; la animación computada (`animationName`) no es `none`.
  - `con reducción de movimiento no hay animación`: `animationName === 'none'` en `.slide` y `.panel`, y `transition-duration` 0 en `.sub`.
  - `el panel cambia con dirección`: pasar de "G1" a "S" → `.panel[data-dir=next]`; de "S" a "G1" → `prev`; la animación se reinicia (el atributo `data-swap` cambia de valor en cada selección).
  - `el panel arranca arriba`: tras seleccionar un subtema con panel desplazado, `scrollTop === 0`.
  - `color de fase`: en `#slide-3` el botón seleccionado "G2" tiene `--phase` = `#c2410c` (computed) y el `.panel` hereda el borde superior de ese color; en `#slide-4` (M) `#0369a1`.
  - `efectos de botones`: `:hover` en `.sub` no seleccionado cambia `transform` o `box-shadow` respecto al reposo; `Comenzar` tiene animación de pulso.
- [ ] **Step 2: Ejecutar** `playwright test -g "dirección|movimiento|panel|fase|efectos" --trace off` → FAIL.
- [ ] **Step 3: Implementar**: `app.js` guarda el índice anterior y asigna `data-dir` al nuevo `.slide`; `selectSubtopic` calcula la dirección por índice de subtema, asigna `data-dir` y un `data-swap` incremental al `.panel`, reinicia `scrollTop` y añade `color` (`--phase`) desde `content.js` (`color` opcional en subtemas: G1/S/G2 de Interfase y las fases de Concepto, M en Fase M).
- [ ] **Step 4: CSS**: entrada de diapositiva (desplazamiento 24 px + fundido, 280 ms); panel: entrada lateral según `data-dir` + barra superior en `--phase` que se "llena" una vez; botones: elevación al pasar el cursor, presionado (`scale(.97)`), indicador lateral del activo; `Comenzar` con pulso suave; todo bajo `@media (prefers-reduced-motion: no-preference)`.
- [ ] **Step 5: Ejecutar la suite completa** → PASS. **Step 6: Capturas/vídeo corto** de la transición y revisión visual. **Step 7: Commit** — `git commit -am "transitions, button effects and visible panel swap"`

### Task 6: Verificación, documentación y entrega

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** `playwright test --trace off` → todo PASS (Expected: `N passed`, 0 failed).
- [ ] **Step 2: Recorrido manual con capturas**: portada, índice con avance, Interfase (vertical), Fase M, Regulación con una definición abierta, a 1280×720, 1024×600 y 800×900.
- [ ] **Step 3:** Actualizar el README (rutas `#slide-N-subtema`, progreso en `localStorage`, glosario).
- [ ] **Step 4:** `git push -u origin claude/interactividad`. Fusionar a `main` solo con confirmación (GitHub Pages se publica desde `main`).
- [ ] **Step 5: Commit** — `git commit -am "update readme"`

---

## Self-review

- **Cobertura:** ciclo clicable en portada → Task 4; progreso → Task 2; transiciones, efectos de botones y cambio de panel → Task 5; flechas en submenú → Task 1; glosario resaltado con definición al clic → Task 3. ✔
- **Consistencia:** las firmas de «Contratos compartidos» (`parseHash`, `goTo`, `renderSlide(..., subId)`, `Progress.*`, `highlightTerms`, `buildCycle`) son las usadas en las tareas 1–5; los `href` del ciclo coinciden con los ids reales (`g1`, `s`, `g2`, `g0`) y con las posiciones de diapositiva (`#slide-3` Interfase, `#slide-4` Fase M, `#slide-2` Concepto). ✔
- **Proporción:** cada tarea termina con la suite completa y una captura cuando hay trabajo visual. ✔
- **Supuestos a confirmar:** (1) la portada deja de usar `portada.png` (queda solo en Integración); (2) las flechas ←/→ en el primer/último botón dan la vuelta; (3) el progreso se guarda en el navegador de cada persona, no en un servidor.
