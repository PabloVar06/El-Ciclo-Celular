# Presentación interactiva "El ciclo celular" — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir una presentación web interactiva (portada → índice con enlaces → una diapositiva por tema con submenú de botones que despliega la información abajo) a partir del documento de biología.

**Architecture:** Un sitio estático sin dependencias: `index.html` + `css/` + `js/` + `img/`. El contenido vive en un único módulo de datos (`js/content.js`); un renderizador genera las diapositivas desde esos datos y un pequeño motor de navegación (hash `#/n`) mueve entre ellas. Sin build ni frameworks, para que se pueda abrir con doble clic o publicar como artefacto.

**Tech Stack:** HTML5, CSS3 (grid/flex), JavaScript ES modules-free (script clásico), Playwright (ya instalado) para pruebas de navegador.

**Spec:** Mensaje del usuario (2026-12-20) + contenido fuente `/root/.claude/uploads/3218cfc9-5911-5065-9abc-b2618d0ba2fe/b1582824-Biologia_Informacion_para_Presentacio_n_1.docx`. Estructura pedida: portada; índice cuyos títulos llevan a su diapositiva; secciones con título, **concepto en el lateral derecho** (si corresponde), **submenú de subtemas como botones horizontales en la zona izquierda/superior**, y **la información se despliega en la parte baja** al seleccionar un botón; imágenes de cada tema.

## Global Constraints

- Idioma: español, textos tomados del docx sin inventar datos (se pueden acortar, no cambiar el sentido).
- Diapositivas: 1 portada, 1 índice, 6 temas (secciones 1–6 del docx), 1 glosario, 1 bibliografía = **10 diapositivas**.
- El índice lista los 8 ítems del docx (1–8); cada título enlaza a `#/<n>` de su diapositiva.
- Cada diapositiva de tema tiene **dos variantes de layout según exista o no concepto** (`concept` presente o ausente en los datos; solo se escribe concepto cuando el docx trae un párrafo introductorio, nunca se inventa):
  - **Con concepto:** título arriba; submenú horizontal de botones a la izquierda; panel "Concepto" a la derecha; panel de información desplegable abajo; imagen del tema visible.
  - **Sin concepto (`.slide--no-concept`):** el submenú pasa a **vertical, más grande, en la zona izquierda**; a su derecha, el panel de información ocupa el resto del ancho y la altura; la imagen del tema va dentro de ese panel (sobre el texto del subtema).
- Sin dependencias externas ni CDN (la red está restringida); todo local, incluida la tipografía (fuentes del sistema).
- Navegación: botones anterior/siguiente, flechas del teclado, botón "Índice" en cada diapositiva.
- Imágenes extraídas del docx: `word/media/image1..6.png` (orden del documento: portada, Fig.1 ciclo, G1, Fig.2 mitosis, Fig.3 checkpoints, Fig.4 regulación G1/S).
- Responsive: usable desde 1024 px de ancho; en pantallas menores el panel de concepto pasa debajo del título.

## Review Focus

- Slide sin concepto: no debe quedar un hueco vacío donde iría el concepto, ni el submenú vertical solaparse con el panel a 1024 px de ancho.
- Enlace del índice a una diapositiva inexistente o hash inválido (`#/99`, `#/abc`) → debe caer en la portada, sin error en consola.
- Cargar la página directamente en `#/5` → debe mostrar esa diapositiva con su primer subtema ya desplegado.
- Cambiar de diapositiva con un subtema abierto y volver → el estado es el primer subtema (sin paneles huérfanos ni dos desplegados a la vez).
- Teclado: flechas no deben cambiar de diapositiva mientras el foco esté en un botón del submenú con Tab; Enter/Espacio activan el botón.
- Una imagen que no carga (ruta mal escrita) → el `alt` visible y el layout no se rompe.
- Sección con tabla (5.1 ciclinas–CDK, glosario) → la tabla debe desbordar con scroll dentro del panel inferior, no fuera de la diapositiva.

---

## File Structure

| Archivo | Responsabilidad |
|---|---|
| `presentacion/index.html` | Contenedor `<main id="deck">`, carga CSS/JS. |
| `presentacion/css/style.css` | Tema, layout de portada/índice/tema, estados del submenú. |
| `presentacion/js/content.js` | Datos: `const SLIDES = [...]` (todo el texto y rutas de imagen). |
| `presentacion/js/render.js` | `renderSlide(slide, index) -> HTMLElement` por tipo de diapositiva. |
| `presentacion/js/app.js` | Navegación (hash, teclado, botones), activación de subtemas. |
| `presentacion/img/` | `portada.png`, `ciclo.png`, `g1.png`, `mitosis.png`, `checkpoints.png`, `regulacion.png`. |
| `presentacion/tests/deck.spec.js` | Pruebas Playwright. |
| `presentacion/tests/extract-images.sh` | Extrae y renombra imágenes del docx. |

## Modelo de datos (compartido por todas las tareas)

```js
// content.js
// type: 'cover' | 'index' | 'topic' | 'glossary' | 'refs'
// Slide = { id: string, type: string, title: string, concept?: string,
//           image?: {src: string, alt: string, caption?: string},
//           subtopics?: Subtopic[] }
// Subtopic = { id: string, label: string, html: string, image?: {src, alt, caption?} }
const SLIDES = [ /* 10 entradas en este orden: cover, index, t1..t6, glossary, refs */ ];
```

Orden y `id` fijos: `portada`, `indice`, `concepto`, `interfase`, `fase-m`, `checkpoints`, `regulacion`, `integracion`, `glosario`, `bibliografia` → posiciones 0–9, hash `#/0`…`#/9`.

---

### Task 1: Esqueleto y extracción de imágenes

**Files:**
- Create: `presentacion/index.html`, `presentacion/tests/extract-images.sh`, `presentacion/img/*.png`
- Test: comprobación por shell

**Interfaces:**
- Produces: seis archivos en `presentacion/img/`: `portada.png`(image1), `ciclo.png`(image2), `g1.png`(image3), `mitosis.png`(image4), `checkpoints.png`(image5), `regulacion.png`(image6); página que carga `css/style.css`, `js/content.js`, `js/render.js`, `js/app.js` en ese orden.

- [ ] **Step 1: Escribir `extract-images.sh`** que haga `unzip` del docx en un directorio temporal (scratchpad) y copie los seis `word/media/imageN.png` con los nombres anteriores.
- [ ] **Step 2: Ejecutar y verificar** — `ls presentacion/img | wc -l` debe imprimir `6`.
- [ ] **Step 3: Abrir cada imagen con la herramienta Read** y confirmar que el mapeo número→contenido coincide con la tabla de arriba; si no, corregir el nombre en el script (el orden del docx es una suposición, no una certeza).
- [ ] **Step 4: Crear `index.html`** con `<main id="deck" aria-live="polite">` y los `<script>` en orden.
- [ ] **Step 5: Commit** — `git add presentacion && git commit -m "scaffold presentation and extract images"`

### Task 2: Datos de contenido

**Files:**
- Create: `presentacion/js/content.js`
- Test: `presentacion/tests/deck.spec.js` (primer test)

**Interfaces:**
- Produces: `SLIDES` global según el modelo de datos.

Subtemas y concepto por diapositiva (texto tomado del docx):

| id | Concepto (panel derecho) | Subtemas (botones) | Imagen |
|---|---|---|---|
| `concepto` (1) | Definición de ciclo celular (primer párrafo del docx) | Interfase · Fase M · G0 · Estado G0 | `ciclo.png` |
| `interfase` (2) | **Sin concepto** (el docx pasa directo a 2.1; layout vertical) | G1 · S · G2 | `g1.png` |
| `fase-m` (3) | "La fase M distribuye el material genético duplicado y divide físicamente la célula" | Profase · Metafase · Anafase · Telofase · Citocinesis | `mitosis.png` |
| `checkpoints` (4) | Definición de checkpoints | G1/S · Intra-S · G2/M · Huso mitótico | `checkpoints.png` |
| `regulacion` (5) | "Red de proteínas que funciona como un sistema de interruptores" | Ciclinas y CDK · RB y E2F · CKI · p53 y p21 · APC/C | `regulacion.png` |
| `integracion` (6) | Primer párrafo de la sección 6 | G1/S · Intra-S · G2/M · Huso · Ciclinas–CDK vs frenos | — (reutiliza `ciclo.png`) |

`glosario`: sin concepto ni submenú, un solo panel con la tabla de 8 términos. `bibliografia`: lista de 4 referencias. Las cajas de aviso del docx (p. ej. aclaración CDC2/CDC20, "Diferencia importante") van como bloque `<aside class="nota">` dentro del subtema correspondiente. Las tablas (5.1, glosario) como `<table>`.

- [ ] **Step 1: Test** `contenido completo` : `SLIDES.length === 10`, `SLIDES.map(s=>s.id)` igual al orden fijo, cada `type==='topic'` tiene `subtopics.length >= 3` salvo `integracion`/`fase-m` etc. con los conteos de la tabla (3,3,5,4,5,5 respectivamente; concepto=4), y todo `image.src` apunta a un archivo existente.
- [ ] **Step 2: Ejecutar** — `npx playwright test tests/deck.spec.js -g contenido --trace off` → FAIL (SLIDES no definido).
- [ ] **Step 3: Escribir `content.js`** con los datos de la tabla; el HTML de cada subtema es el texto del docx de esa subsección (viñetas como `<ul>`).
- [ ] **Step 4: Ejecutar** → PASS.
- [ ] **Step 5: Commit** — `git commit -m "add slide content data"`

### Task 3: Renderizado y navegación

**Files:**
- Create: `presentacion/js/render.js`, `presentacion/js/app.js`
- Test: `presentacion/tests/deck.spec.js`

**Interfaces:**
- Consumes: `SLIDES`.
- Produces: `renderSlide(slide: Slide, index: number): HTMLElement`; `goTo(n: number): void` (acota a 0–9, actualiza `location.hash` a `#/n`); `selectSubtopic(slideEl: HTMLElement, subId: string): void`.

`renderSlide` añade la clase `slide--no-concept` cuando `slide.concept` es `undefined` o vacío, y en ese caso **no** renderiza `aside.concept`.

Estructura DOM de una diapositiva de tema (selectores que usan las pruebas):
`section.slide[data-id]` › `h2.slide-title` · `nav.submenu[role=tablist]` › `button.sub[role=tab][data-sub][aria-selected]` · `aside.concept` · `figure.slide-img` · `div.panel[role=tabpanel]` (parte baja, un solo panel visible).
Índice: `ol.toc` › `li` › `a[href="#/n"]` (una por ítem 1–8; 7→`#/8`, 8→`#/9`, 1–6→`#/2..#/7`).

- [ ] **Step 1: Pruebas** (Playwright, `file://…/index.html`):
  - `sin-concepto`: en `#/3` (Interfase) la sección tiene clase `slide--no-concept` y no existe `aside.concept`; en `#/4` (Fase M) existe `aside.concept` y no tiene esa clase.
  - `portada`: en `#/0` se ve `h1` con "EL CICLO CELULAR" y botón "Comenzar" que lleva a `#/1`.
  - `indice`: hay 8 enlaces; hacer clic en el de "4. Puntos de control" deja `location.hash === '#/5'` y `.slide[data-id=checkpoints]` visible.
  - `submenu`: en `#/5` (Puntos de control), hay 4 `button.sub`; al hacer clic en "Intra-S" ese botón tiene `aria-selected=true`, el `.panel` contiene "estrés replicativo" y no contiene "restricción" (el texto de G1/S).
  - `un-solo-panel`: tras clicks sucesivos solo hay un `.panel` visible.
  - `teclado`: `ArrowRight` en `#/2` → `#/3`; con foco en un `button.sub`, `ArrowRight` NO cambia de diapositiva.
  - `hash-invalido` (Review Focus): `#/99` y `#/abc` muestran la portada y no emiten errores de consola.
  - `carga-directa` (Review Focus): abrir `#/5` directo muestra el primer subtema desplegado.
  - `estado-al-volver` (Review Focus): abrir un subtema, ir y volver → solo el primero desplegado.
  - `imagen-rota` (Review Focus): con `image.src` inexistente el `alt` es visible y `.submenu` sigue visible.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Implementar `renderSlide`** por `type` con las clases/selectores indicados; `figure` usa `<img alt>` y `<figcaption>`; el renderizado de una imagen con `onerror` marca `figure.is-broken` (muestra el `alt`).
- [ ] **Step 4: Implementar `app.js`**: parseo de `#/n` (entero 0–9, si no → 0), un listener `hashchange`, listener de teclado que ignora flechas si `document.activeElement.matches('.sub')`, delegación de clics en `.sub`, botones Anterior/Siguiente/Índice fijos en el pie.
- [ ] **Step 5: Ejecutar** → PASS.
- [ ] **Step 6: Commit** — `git commit -m "add renderer and navigation"`

### Task 4: Diseño visual y responsive

**Files:**
- Create: `presentacion/css/style.css`
- Test: `presentacion/tests/deck.spec.js`

**Interfaces:** Consume los selectores de la Task 3.

Layout sin concepto (`.slide--no-concept`): grid de 2 columnas bajo el título; columna izquierda ~28 % con `.submenu` en `flex-direction: column`, botones de ancho completo y tipografía mayor; columna derecha con `.panel` a toda la altura disponible (`overflow:auto`) que contiene la imagen y el texto.

Layout con concepto (grid, 16:9 centrado, `max-width: 1280px`): fila 1 título; fila 2 = columna izquierda (`.submenu` como fila horizontal con `flex-wrap`, bajo ella `figure.slide-img`) + columna derecha (`aside.concept`, ~30 %); fila 3 = `.panel` ancho completo (altura máx. ~38 vh, `overflow:auto` → cubre tablas desbordadas, Review Focus). Botón activo con color de acento y subrayado; transición de 150 ms al cambiar de panel. Paleta biológica (verdes/azules) con contraste ≥ 4.5:1 en texto.

- [ ] **Step 1: Pruebas**: a 1280×720 en `#/3` (sin concepto) el `.submenu` está a la izquierda del `.panel` (misma banda vertical, `submenu.right <= panel.left`) y sus botones están apilados (cada botón con `y` mayor que el anterior); en `#/4` (con concepto) el `.submenu` está por encima del `.panel` (bounding boxes) y a la izquierda del `aside.concept`; a 800×900 `aside.concept` queda por debajo del título; en `#/6` (regulación) con la tabla de ciclinas el `.panel` tiene `scrollHeight >= clientHeight` sin que `document.documentElement.scrollWidth` supere el viewport.
- [ ] **Step 2: Ejecutar** → FAIL.
- [ ] **Step 3: Escribir `style.css`** según el layout descrito.
- [ ] **Step 4: Ejecutar** → PASS; capturar screenshots (deviceScaleFactor 1) de portada, índice, `#/3` (sin concepto), `#/4` y `#/6` y revisarlas visualmente.
- [ ] **Step 5: Commit** — `git commit -m "style presentation"`

### Task 5: Verificación final y publicación

**Files:** ninguno nuevo.

- [ ] **Step 1: Ejecutar toda la suite** — `npx playwright test --trace off` → todo PASS.
- [ ] **Step 2: Recorrer a mano** las 10 diapositivas por teclado y por el índice; confirmar que todos los subtemas de la tabla de la Task 2 existen y que cada tema muestra su imagen.
- [ ] **Step 3: Publicar** como artefacto (leer antes `guide` topic `pages`/`design`) y entregar el enlace; ofrecer descarga de la carpeta.
- [ ] **Step 4: Commit final** — `git commit -m "final verification"`

---

## Self-review

- **Cobertura:** portada (T3), índice con enlaces (T3), título + concepto derecha + submenú de botones + despliegue abajo + imágenes (T2–T4), glosario y bibliografía (T2). ✔
- **Consistencia:** ids, hashes (`#/0`–`#/9`) y selectores son los mismos en T2–T4. ✔
- **Supuestos a confirmar:** (0) la única diapositiva de tema sin concepto en el docx es Interfase; si quieres que otras también usen el layout vertical basta con quitarles `concept` en `content.js`; (1) "lateral izquierdo… de forma horizontal" se interpreta como una fila horizontal de botones en la zona izquierda, sobre el panel inferior; (2) glosario y bibliografía se incluyen como diapositivas 8 y 9 porque el índice del docx las lista; (3) el mapeo imagen→contenido se verifica en T1 Step 3.
