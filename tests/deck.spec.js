const { test, expect } = require('playwright/test');
const path = require('path');
const fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const ROOT = path.resolve(__dirname, '..');

const ORDER = ['portada','indice','concepto','interfase','fase-m','checkpoints','regulacion','integracion','glosario','bibliografia'];
const SUBS = { concepto: 4, interfase: 3, 'fase-m': 5, checkpoints: 4, regulacion: 5, integracion: 5 };

test('contenido completo', async ({ page }) => {
  await page.goto(URL);
  const slides = await page.evaluate(() => SLIDES);
  expect(slides.map(s => s.id)).toEqual(ORDER);
  for (const s of slides) {
    if (SUBS[s.id] !== undefined) expect(s.subtopics.length, s.id).toBe(SUBS[s.id]);
    const imgs = [s.image, ...(s.subtopics || []).map(t => t.image)].filter(Boolean);
    for (const im of imgs) expect(fs.existsSync(path.join(ROOT, im.src)), im.src).toBe(true);
  }
  expect(slides.find(s => s.id === 'interfase').concept).toBeFalsy();
  for (const id of ['concepto','fase-m','checkpoints','regulacion','integracion'])
    expect(slides.find(s => s.id === id).concept, id).toBeTruthy();
});

// ---------- Task 3: render + navigation ----------
const open = (page, hash = '') => page.goto(URL + hash);

test('portada: título y botón Comenzar', async ({ page }) => {
  await open(page, '#slide-0');
  await expect(page.locator('h1')).toContainText('EL CICLO CELULAR', { ignoreCase: true });
  await page.getByText('Comenzar').click();
  expect(await page.evaluate(() => location.hash)).toBe('#slide-1');
});

test('indice: 8 enlaces que llevan a su diapositiva', async ({ page }) => {
  await open(page, '#slide-1');
  await expect(page.locator('ol.toc li a')).toHaveCount(8);
  const hrefs = await page.evaluate(() => [...document.querySelectorAll('ol.toc a')].map(a => a.getAttribute('href')));
  expect(hrefs).toEqual(['#slide-2','#slide-3','#slide-4','#slide-5','#slide-6','#slide-7','#slide-8','#slide-9']);
  await page.locator('ol.toc li a', { hasText: 'Puntos de control' }).click();
  expect(await page.evaluate(() => location.hash)).toBe('#slide-5');
  await expect(page.locator('.slide[data-id=checkpoints]')).toBeVisible();
});

test('submenu: botón activa su panel y solo uno visible', async ({ page }) => {
  await open(page, '#slide-5');
  await expect(page.locator('button.sub')).toHaveCount(4);
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await expect(page.locator('button.sub', { hasText: 'Intra-S' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.panel')).toContainText('estrés replicativo');
  await expect(page.locator('.panel')).not.toContainText('punto de restricción');
  await page.locator('button.sub', { hasText: 'G2/M' }).click();
  await expect(page.locator('.panel:visible')).toHaveCount(1);
  await expect(page.locator('button.sub[aria-selected=true]')).toHaveCount(1);
});

test('sin-concepto: Interfase usa layout vertical; Fase M no', async ({ page }) => {
  await open(page, '#slide-3');
  await expect(page.locator('.slide')).toHaveClass(/slide--no-concept/);
  await expect(page.locator('aside.concept')).toHaveCount(0);
  await open(page, '#slide-4');
  await expect(page.locator('.slide')).not.toHaveClass(/slide--no-concept/);
  await expect(page.locator('aside.concept')).toHaveCount(1);
});

test('teclado: flechas navegan, pero no desde un botón del submenú', async ({ page }) => {
  await open(page, '#slide-2');
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => location.hash)).toBe('#slide-3');
  await page.keyboard.press('ArrowLeft');
  expect(await page.evaluate(() => location.hash)).toBe('#slide-2');
  await page.locator('button.sub').first().focus();
  await page.keyboard.press('ArrowRight');
  expect(await page.evaluate(() => location.hash.split('-').slice(0, 2).join('-'))).toBe('#slide-2');
});

test('hash inválido cae en la portada sin errores', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  for (const h of ['#slide-99', '#slide-abc', '#slide--1']) {
    await open(page, h);
    await expect(page.locator('.slide[data-id=portada]')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('carga directa muestra el primer subtema', async ({ page }) => {
  await open(page, '#slide-5');
  await expect(page.locator('button.sub').first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.panel')).toContainText('Verifica tamaño celular');
});

test('al volver a una diapositiva queda solo el primer subtema', async ({ page }) => {
  await open(page, '#slide-5');
  await page.locator('button.sub').nth(2).click();
  await page.evaluate(() => { location.hash = '#slide-6'; });
  await expect(page.locator('.slide[data-id=regulacion]')).toBeVisible();
  await page.evaluate(() => { location.hash = '#slide-5'; });
  await expect(page.locator('button.sub[aria-selected=true]')).toHaveCount(1);
  await expect(page.locator('button.sub').first()).toHaveAttribute('aria-selected', 'true');
});

test('imagen rota: se ve el alt y el layout sigue', async ({ page }) => {
  await open(page, '#slide-0');
  await page.evaluate(() => { SLIDES[2].image.src = 'img/no-existe.png'; location.hash = '#slide-2'; });
  await expect(page.locator('figure.is-broken .alt-text')).toContainText('Figura 1');
  await expect(page.locator('.submenu')).toBeVisible();
});

// ---------- Task 4: layout ----------
const box = (page, sel) => page.locator(sel).first().boundingBox();

const FOOT = 52;
const imgReady = page => page.locator('figure.slide-img img').first().evaluate(i => i.decode().catch(() => {}));
const ratio = async page => {
  const l = await box(page, '.col-left'), r = await box(page, '.col-right');
  return l.width / (l.width + r.width);
};

test('con concepto: concepto a la izquierda, menú y panel a la derecha, 50/50', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, '#slide-4');
  const concept = await box(page, 'aside.concept');
  const menu = await box(page, '.submenu');
  const panel = await box(page, '.panel');
  expect(concept.x + concept.width).toBeLessThanOrEqual(menu.x + 1);
  expect(menu.y + menu.height).toBeLessThanOrEqual(panel.y + 1);
  const r = await ratio(page);
  expect(r).toBeGreaterThan(0.45);
  expect(r).toBeLessThan(0.55);
  const rows = await page.locator('button.sub').evaluateAll(bs => new Set(bs.map(b => Math.round(b.getBoundingClientRect().y))).size);
  expect(rows).toBeLessThanOrEqual(2);
});

test('con concepto: la imagen va debajo del concepto', async ({ page }) => {
  await open(page, '#slide-4');
  await imgReady(page);
  const concept = await box(page, 'aside.concept');
  const fig = await box(page, 'figure.slide-img');
  const menu = await box(page, '.submenu');
  expect(fig.y).toBeGreaterThanOrEqual(concept.y + concept.height - 1);
  expect(fig.x + fig.width).toBeLessThanOrEqual(menu.x + 1);
});

for (const [w, h] of [[1280, 720], [1024, 600]]) {
  test(`temas con concepto caben sin scroll de página (${w}x${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const n of [2, 4, 5, 6, 7]) {
      await open(page, '#slide-' + n);
      await imgReady(page);
      for (const sel of ['.panel', 'figure.slide-img', 'aside.concept']) {
        const b = await box(page, sel);
        expect(b.y + b.height, `slide ${n} ${sel}`).toBeLessThanOrEqual(h - FOOT + 1);
      }
    }
  });
  test(`sin concepto: menú vertical, imagen debajo, panel a la derecha 50/50 (${w}x${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, '#slide-3');
    await imgReady(page);
    const ys = await page.locator('button.sub').evaluateAll(bs => bs.map(b => b.getBoundingClientRect().y));
    expect(ys.length).toBe(3);
    expect(ys[1]).toBeGreaterThan(ys[0]);
    expect(ys[2]).toBeGreaterThan(ys[1]);
    const menu = await box(page, '.submenu');
    const fig = await box(page, 'figure.slide-img');
    const panel = await box(page, '.panel');
    expect(fig.y).toBeGreaterThanOrEqual(menu.y + menu.height - 1);
    expect(fig.x + fig.width).toBeLessThanOrEqual(panel.x + 1);
    const r = await ratio(page);
    expect(r).toBeGreaterThan(0.45);
    expect(r).toBeLessThan(0.55);
    expect(fig.y + fig.height).toBeLessThanOrEqual(h - FOOT + 1);
    expect(panel.y + panel.height).toBeLessThanOrEqual(h - FOOT + 1);
  });
}

test('responsive: en 800px el concepto queda bajo el título', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await open(page, '#slide-4');
  const title = await box(page, '.slide-title');
  const concept = await box(page, 'aside.concept');
  expect(concept.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
  expect(concept.x).toBeLessThan(100);
});

test('tabla desborda dentro del panel, no de la página', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await open(page, '#slide-6');
  const m = await page.evaluate(() => {
    const p = document.querySelector('.panel');
    return { oy: getComputedStyle(p).overflowY, sw: document.documentElement.scrollWidth, iw: innerWidth,
             bottom: p.getBoundingClientRect().bottom, ih: innerHeight };
  });
  expect(m.oy).toBe('auto');
  expect(m.sw).toBeLessThanOrEqual(m.iw);
  expect(m.bottom).toBeLessThanOrEqual(m.ih);
});

test('índice, glosario y bibliografía: el título va arriba del contenido', async ({ page }) => {
  for (const [h, sel] of [['#slide-1', 'ol.toc'], ['#slide-8', '.panel'], ['#slide-9', '.panel']]) {
    await open(page, h);
    const t = await box(page, '.slide-title');
    const c = await box(page, sel);
    expect(t.y + t.height, h).toBeLessThanOrEqual(c.y + 1);
  }
});

test('el pie de figura no es más ancho que su imagen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const n of [2, 4, 5, 6]) { // las que tienen pie de figura
    await open(page, '#slide-' + n);
    await imgReady(page);
    await expect.poll(async () => {
      const img = await box(page, 'figure.slide-img img');
      const cap = await box(page, 'figure.slide-img figcaption');
      return cap.width - img.width;
    }, { message: `slide ${n}` }).toBeLessThanOrEqual(1);
  }
});

test('el pie largo hace wrap en varias líneas', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, '#slide-4');
  await imgReady(page);
  const { h, lh } = await page.locator('figcaption').evaluate(c => ({ h: c.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(c).lineHeight) || 16 }));
  expect(h).toBeGreaterThan(lh * 1.5);
});

// ---------- Tipografías ----------
test('títulos en Space Grotesk (500/700) y cuerpo en DM Sans (400/500)', async ({ page }) => {
  await open(page, '#slide-4');
  const f = await page.evaluate(() => {
    const cs = (sel) => { const c = getComputedStyle(document.querySelector(sel)); return [c.fontFamily, c.fontWeight]; };
    return { h2: cs('.slide-title'), concept: cs('.concept h3'), body: cs('.panel p'), sub: cs('button.sub'), nav: cs('#controls button') };
  });
  expect(f.h2[0]).toMatch(/^"?Space Grotesk"?/);
  expect(['500', '700']).toContain(f.h2[1]);
  expect(f.concept[0]).toMatch(/^"?Space Grotesk"?/);
  for (const k of ['body', 'sub', 'nav']) expect(f[k][0], k).toMatch(/^"?DM Sans"?/);
  expect(f.body[1]).toBe('400');
  expect(['400', '500']).toContain(f.sub[1]);
  await open(page, '#slide-0');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('h1')).fontFamily)).toMatch(/^"?Space Grotesk"?/);
});

test('las 4 fuentes locales cargan (sin red externa)', async ({ page }) => {
  await open(page, '#slide-4');
  const statuses = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('500 1em "Space Grotesk"'), document.fonts.load('700 1em "Space Grotesk"'),
      document.fonts.load('400 1em "DM Sans"'), document.fonts.load('500 1em "DM Sans"')]);
    return [...document.fonts].map(f => `${f.family.replace(/"/g, '')}:${f.weight}:${f.status}`).sort();
  });
  expect(statuses).toEqual(['DM Sans:400:loaded', 'DM Sans:500:loaded', 'Space Grotesk:500:loaded', 'Space Grotesk:700:loaded']);
});


// ---------- Interactividad · Task 1: rutas con subtema y flechas ----------
const selectedSub = page => page.locator('button.sub[aria-selected=true]');

test('ruta con subtema selecciona ese subtema', async ({ page }) => {
  await open(page, '#slide-3-g2');
  await expect(selectedSub(page)).toContainText('G2');
  await expect(page.locator('.panel')).toContainText('tubulina');
  await open(page, '#slide-6-p53-p21');
  await expect(selectedSub(page)).toContainText('p53 y p21');
});

test('subtema inexistente cae en el primero sin errores', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await open(page, '#slide-3-xyz');
  await expect(selectedSub(page)).toContainText('Fase G1');
  expect(errors).toEqual([]);
});

test('flechas en menú horizontal', async ({ page }) => {
  await open(page, '#slide-4');
  await page.locator('button.sub').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(selectedSub(page)).toContainText('Metafase');
  await expect(page.locator('button.sub', { hasText: 'Metafase' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(selectedSub(page)).toContainText('Citocinesis');
  await page.keyboard.press('Home');
  await expect(selectedSub(page)).toContainText('Profase');
  await page.keyboard.press('ArrowLeft');
  await expect(selectedSub(page)).toContainText('Citocinesis');
  expect(await page.evaluate(() => location.hash.startsWith('#slide-4'))).toBe(true);
});

test('flechas en menú vertical', async ({ page }) => {
  await open(page, '#slide-3');
  await page.locator('button.sub').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(selectedSub(page)).toContainText('Fase S');
  await page.keyboard.press('ArrowUp');
  await expect(selectedSub(page)).toContainText('Fase G1');
});

test('solo un botón del submenú tiene tabindex 0', async ({ page }) => {
  await open(page, '#slide-5');
  expect(await page.locator('button.sub[tabindex="0"]').count()).toBe(1);
  await page.locator('button.sub').nth(2).click();
  expect(await page.locator('button.sub[tabindex="0"]').count()).toBe(1);
  await expect(page.locator('button.sub[tabindex="0"]')).toHaveAttribute('aria-selected', 'true');
});

// ---------- Interactividad · Task 2: progreso ----------
test('barra de progreso refleja la posición', async ({ page }) => {
  await open(page, '#slide-0');
  const bar = page.locator('#progress-bar');
  await expect(bar).toHaveAttribute('role', 'progressbar');
  await expect(bar).toHaveAttribute('aria-valuenow', '1');
  const w0 = (await bar.boundingBox()).width;
  await open(page, '#slide-9');
  await expect(bar).toHaveAttribute('aria-valuenow', '10');
  await expect(bar).toHaveAttribute('aria-valuemax', '10');
  await expect(page.locator('#progress-bar span')).toBeVisible();
  expect(w0).toBeGreaterThan(0);
});

test('puntos de progreso: actual, visitadas y navegación', async ({ page }) => {
  await open(page, '#slide-0');
  await expect(page.locator('#progress-dots button')).toHaveCount(10);
  await expect(page.locator('#progress-dots button[aria-current=true]')).toHaveAttribute('data-n', '0');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#progress-dots button[data-n="0"]')).toHaveClass(/is-seen/);
  await expect(page.locator('#progress-dots button[data-n="5"]')).not.toHaveClass(/is-seen/);
  await page.locator('#progress-dots button[data-n="4"]').click();
  expect(await page.evaluate(() => location.hash)).toBe('#slide-4');
});

test('subtemas vistos se marcan', async ({ page }) => {
  await open(page, '#slide-5');
  await expect(page.locator('button.sub.is-seen')).toHaveCount(1);
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await expect(page.locator('button.sub.is-seen')).toHaveCount(2);
  await expect(page.locator('button.sub', { hasText: 'Intra-S' })).toHaveClass(/is-seen/);
  await expect(page.locator('button.sub', { hasText: 'G2/M' })).not.toHaveClass(/is-seen/);
});

test('el índice muestra el avance por tema', async ({ page }) => {
  await open(page, '#slide-5');
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await open(page, '#slide-1');
  const link = page.locator('a.toc-link', { hasText: 'Puntos de control' });
  await expect(link).toHaveAttribute('data-progress', '2/4');
  await open(page, '#slide-5');
  for (const t of ['G2/M', 'Huso mitótico']) await page.locator('button.sub', { hasText: t }).click();
  await open(page, '#slide-1');
  await expect(link).toHaveAttribute('data-progress', '✓');
});

test('el progreso persiste al recargar y se puede reiniciar', async ({ page }) => {
  await open(page, '#slide-5');
  await page.locator('button.sub', { hasText: 'G2/M' }).click();
  await open(page, '#slide-1');
  await page.reload();
  await expect(page.locator('a.toc-link', { hasText: 'Puntos de control' })).toHaveAttribute('data-progress', '2/4');
  await page.locator('#reset-progress').click();
  await expect(page.locator('a.toc-link[data-progress]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('a.toc-link[data-progress]')).toHaveCount(0);
});

test('sin localStorage la app sigue funcionando', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('bloqueado'); };
    Storage.prototype.getItem = () => { throw new Error('bloqueado'); };
  });
  await open(page, '#slide-5');
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await expect(page.locator('button.sub.is-seen')).toHaveCount(2);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

test('JSON corrupto en localStorage se ignora', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => localStorage.setItem('ciclo-celular:progress:v1', '{no es json'));
  await open(page, '#slide-1');
  await expect(page.locator('a.toc-link')).toHaveCount(8);
  expect(errors).toEqual([]);
});

// ---------- Interactividad · Task 3: glosario ----------
test('el resaltado de términos no altera el texto ni toca enlaces o encabezados', async ({ page }) => {
  await open(page, '#slide-0');
  const r = await page.evaluate(() => {
    const bad = [];
    let terms = 0;
    for (const s of SLIDES.filter(s => s.subtopics)) {
      for (const t of s.subtopics) {
        const a = document.createElement('div'); a.innerHTML = t.html;
        const b = document.createElement('div'); b.innerHTML = t.html;
        highlightTerms(b);
        terms += b.querySelectorAll('button.term').length;
        if (a.textContent !== b.textContent) bad.push(s.id + '/' + t.id + ': texto distinto');
        if (b.querySelector('a .term, th .term, button button')) bad.push(s.id + '/' + t.id + ': término en lugar prohibido');
      }
    }
    return { bad, terms };
  });
  expect(r.bad).toEqual([]);
  expect(r.terms).toBeGreaterThan(5);
});

test('términos resaltados en el panel', async ({ page }) => {
  await open(page, '#slide-3-s');
  await expect(page.locator('.panel button.term[data-term=adn]')).toHaveCount(1);
  await expect(page.locator('.panel button.term[data-term=cromatidas]')).toHaveCount(1);
});

test('clic en un término abre su definición y Esc la cierra devolviendo el foco', async ({ page }) => {
  await open(page, '#slide-4-metafase');
  const term = page.locator('button.term[data-term=cinetocoro]');
  await term.click();
  const pop = page.locator('#term-pop');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText('Cinetocoro');
  await expect(pop).toContainText('Estructura proteica del cromosoma');
  await expect(pop).toHaveAttribute('role', 'dialog');
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await expect(term).toBeFocused();
});

test('clic fuera cierra; abrir otro término reemplaza al anterior', async ({ page }) => {
  await open(page, '#slide-3-s');
  await page.locator('button.term[data-term=adn]').click();
  await expect(page.locator('#term-pop')).toContainText('Ácido desoxirribonucleico');
  await page.locator('button.term[data-term=cromatidas]').click();
  await expect(page.locator('#term-pop')).toHaveCount(1);
  await expect(page.locator('#term-pop')).toContainText('Copias idénticas');
  await page.locator('.slide-title').click();
  await expect(page.locator('#term-pop')).toHaveCount(0);
});

test('cambiar de subtema o de diapositiva cierra la definición', async ({ page }) => {
  await open(page, '#slide-3-s');
  await page.locator('button.term[data-term=adn]').click();
  await page.locator('button.sub', { hasText: 'Fase G2' }).click();
  await expect(page.locator('#term-pop')).toHaveCount(0);
  await page.locator('button.sub', { hasText: 'Fase S' }).click();
  await page.locator('button.term[data-term=adn]').click();
  await page.evaluate(() => { location.hash = '#slide-2'; });
  await expect(page.locator('#term-pop')).toHaveCount(0);
});

test('la definición queda dentro del viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await open(page, '#slide-3-s');
  const terms = page.locator('.panel button.term');
  const n = await terms.count();
  for (const i of [0, n - 1]) {
    await terms.nth(i).click();
    const b = await box(page, '#term-pop');
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(1024);
    expect(b.y + b.height).toBeLessThanOrEqual(600);
    await page.keyboard.press('Escape');
  }
});

test('sin términos en glosario y bibliografía; tabla de ciclinas sin términos en th', async ({ page }) => {
  for (const h of ['#slide-8', '#slide-9']) {
    await open(page, h);
    await expect(page.locator('button.term')).toHaveCount(0);
  }
  await open(page, '#slide-6');
  await expect(page.locator('th button.term')).toHaveCount(0);
  await expect(page.locator('td button.term').first()).toBeVisible();
});

test('la tabla del glosario se genera desde GLOSSARY', async ({ page }) => {
  await open(page, '#slide-8');
  const g = await page.evaluate(() => GLOSSARY.map(x => x.label));
  expect(g.length).toBe(8);
  const rows = await page.locator('.panel tbody tr td:first-child').allTextContents();
  expect(rows).toEqual(g);
});

// ---------- Interactividad · Task 4: ciclo en la portada ----------
const PHASES = { g1: '#slide-3-g1', s: '#slide-3-s', g2: '#slide-3-g2', m: '#slide-4', g0: '#slide-2-g0' };

test('el ciclo tiene 5 fases enlazadas', async ({ page }) => {
  await open(page, '#slide-0');
  await expect(page.locator('svg.cycle a[data-phase]')).toHaveCount(5);
  for (const [ph, href] of Object.entries(PHASES)) {
    const a = page.locator(`svg.cycle a[data-phase=${ph}]`);
    await expect(a).toHaveAttribute('href', href);
    expect(await a.getAttribute('aria-label')).toMatch(/^Fase /);
  }
});

test('clic en una fase abre su diapositiva y subtema', async ({ page }) => {
  await open(page, '#slide-0');
  await page.locator('svg.cycle a[data-phase=g2]').click();
  expect(await page.evaluate(() => location.hash)).toBe('#slide-3-g2');
  await expect(selectedSub(page)).toContainText('G2');
  await open(page, '#slide-0');
  await page.locator('svg.cycle a[data-phase=m]').click();
  await expect(page.locator('.slide[data-id=fase-m]')).toBeVisible();
  await open(page, '#slide-0');
  await page.locator('svg.cycle a[data-phase=g0]').click();
  await expect(page.locator('.slide[data-id=concepto]')).toBeVisible();
  await expect(selectedSub(page)).toContainText('G0');
});

test('al pasar el cursor se describe la fase y se atenúan las demás', async ({ page }) => {
  await open(page, '#slide-0');
  const center = page.locator('svg.cycle .cycle-center');
  const before = await center.textContent();
  await page.locator('svg.cycle a[data-phase=s]').hover();
  await expect(center).toContainText('Fase S');
  await expect(page.locator('svg.cycle')).toHaveAttribute('data-active', 's');
  expect(await center.textContent()).not.toBe(before);
  await page.mouse.move(5, 400);
  await expect(page.locator('svg.cycle')).not.toHaveAttribute('data-active', /.+/);
  expect(await center.textContent()).toBe(before);
});

test('el ciclo se recorre con teclado', async ({ page }) => {
  await open(page, '#slide-0');
  await page.locator('svg.cycle a[data-phase=g1]').focus();
  await expect(page.locator('svg.cycle')).toHaveAttribute('data-active', 'g1');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await expect(page.locator('svg.cycle a[data-phase=g0]')).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => location.hash)).toBe('#slide-2-g0');
});

test('animación de entrada y modo sin movimiento', async ({ page }) => {
  await open(page, '#slide-0');
  await expect(page.locator('svg.cycle')).toHaveClass(/is-animating/);
  await expect(page.locator('svg.cycle circle.cell')).toHaveCount(1);
  const ctx = await page.context().browser().newContext({ reducedMotion: 'reduce' });
  const p2 = await ctx.newPage();
  await p2.goto(URL + '#slide-0');
  await expect(p2.locator('svg.cycle')).not.toHaveClass(/is-animating/);
  await expect(p2.locator('svg.cycle circle.cell')).toHaveCount(0);
  for (const ph of ['g1', 's', 'g2', 'm', 'g0']) {
    expect(await p2.locator(`svg.cycle a[data-phase=${ph}]`).evaluate(a => getComputedStyle(a).opacity)).toBe('1');
  }
  await ctx.close();
});

for (const [w, h] of [[1280, 720], [1024, 600], [800, 900]]) {
  test(`portada: ciclo y Comenzar caben (${w}x${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, '#slide-0');
    const svg = await box(page, 'svg.cycle');
    const btn = await box(page, 'a.btn');
    expect(svg.width).toBeGreaterThanOrEqual(280);
    expect(svg.y + svg.height).toBeLessThanOrEqual(h - FOOT + 1);
    expect(btn.y + btn.height).toBeLessThanOrEqual(h - FOOT + 1);
  });
}

// ---------- Interactividad · Task 5: transiciones y efectos ----------
const anim = (page, sel) => page.locator(sel).first().evaluate(e => getComputedStyle(e).animationName);

test('la diapositiva entra con dirección y animación', async ({ page }) => {
  await open(page, '#slide-2');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.slide[data-dir=next]')).toBeVisible();
  expect(await anim(page, '.slide')).not.toBe('none');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.slide[data-dir=prev]')).toBeVisible();
  expect(await anim(page, '.slide')).not.toBe('none');
});

test('con reducción de movimiento no hay animaciones', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage();
  await p.goto(URL + '#slide-2');
  await p.keyboard.press('ArrowRight');
  await p.locator('button.sub').nth(1).click();
  expect(await anim(p, '.slide')).toBe('none');
  expect(await anim(p, '.panel')).toBe('none');
  expect(await p.locator('button.sub').first().evaluate(b => getComputedStyle(b).transitionDuration)).toMatch(/^0s/);
  await ctx.close();
});

test('el panel cambia con dirección y reinicia la animación', async ({ page }) => {
  await open(page, '#slide-3');
  const panel = page.locator('.panel');
  await page.locator('button.sub', { hasText: 'Fase S' }).click();
  await expect(panel).toHaveAttribute('data-dir', 'next');
  const swap1 = await panel.getAttribute('data-swap');
  expect(await anim(page, '.panel')).not.toBe('none');
  await page.locator('button.sub', { hasText: 'Fase G1' }).click();
  await expect(panel).toHaveAttribute('data-dir', 'prev');
  expect(await panel.getAttribute('data-swap')).not.toBe(swap1);
});

test('el panel vuelve arriba al cambiar de subtema', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 480 });
  await open(page, '#slide-3');
  const scrollable = await page.locator('.panel').evaluate(p => { p.scrollTop = 999; return p.scrollHeight > p.clientHeight && p.scrollTop > 0; });
  expect(scrollable).toBe(true);
  await page.locator('button.sub', { hasText: 'Fase S' }).click();
  expect(await page.locator('.panel').evaluate(p => p.scrollTop)).toBe(0);
});

test('color de fase en el botón activo y el borde del panel', async ({ page }) => {
  await open(page, '#slide-3-g2');
  expect(await page.locator('.panel').evaluate(p => getComputedStyle(p).getPropertyValue('--phase').trim())).toBe('#c2410c');
  expect(await page.locator('.panel').evaluate(p => getComputedStyle(p).borderTopColor)).toBe('rgb(194, 65, 12)');
  expect(await selectedSub(page).evaluate(b => getComputedStyle(b).backgroundColor)).toBe('rgb(194, 65, 12)');
  await open(page, '#slide-4');
  expect(await page.locator('.panel').evaluate(p => getComputedStyle(p).borderTopColor)).toBe('rgb(3, 105, 161)');
});

test('efectos de botones: elevación al pasar el cursor y pulso en Comenzar', async ({ page }) => {
  await open(page, '#slide-4');
  const sub = page.locator('button.sub[aria-selected=false]').first();
  const rest = await sub.evaluate(b => getComputedStyle(b).transform + '|' + getComputedStyle(b).boxShadow);
  await sub.hover();
  await expect.poll(() => sub.evaluate(b => getComputedStyle(b).transform + '|' + getComputedStyle(b).boxShadow)).not.toBe(rest);
  await open(page, '#slide-0');
  expect(await anim(page, 'a.btn')).not.toBe('none');
});
