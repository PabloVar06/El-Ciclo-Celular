const { test, expect } = require('playwright/test');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const open = (page, hash = '') => page.goto(URL + hash);
const box = (page, sel) => page.locator(sel).first().boundingBox();

// ---------- humo: la base funciona ----------
test('base: portada con anillo de fases, índice y pestañas', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await open(page, '#slide-0');
  await expect(page.locator('h1')).toContainText('EL CICLO CELULAR', { ignoreCase: true });
  await expect(page.locator('svg.ring g.ph')).not.toHaveCount(0);
  await page.getByText('Comenzar').click();
  await expect(page.locator('.slide[data-id=indice]')).toBeVisible();
  await expect(page.locator('.toc li')).toHaveCount(8);
  await open(page, '#slide-5');
  await expect(page.locator('button.sub')).toHaveCount(4);
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await expect(page.locator('.panel')).toContainText('estrés replicativo');
  expect(errors).toEqual([]);
});

// ---------- 1. Anillo de la portada: G0 + enlaces a subtemas ----------
const selectedSub = page => page.locator('button.sub[aria-selected=true]');

test('ruta con subtema selecciona ese subtema; subtema inexistente cae en el primero', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await open(page, '#slide-3-g2');
  await expect(selectedSub(page)).toContainText('G2');
  await open(page, '#slide-6-p53-p21');
  await expect(selectedSub(page)).toContainText('p53 y p21');
  await open(page, '#slide-3-xyz');
  await expect(selectedSub(page)).toContainText('Fase G1');
  await open(page, '#slide-99');
  await expect(page.locator('.slide[data-id=portada]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('el anillo incluye G0 junto a G1, S, G2 y M', async ({ page }) => {
  await open(page, '#slide-0');
  await expect(page.locator('svg.ring g.ph')).toHaveCount(5);
  const g0 = page.locator('svg.ring g.ph[data-phase=g0]');
  await expect(g0).toHaveAttribute('role', 'link');
  expect(await g0.getAttribute('aria-label')).toContain('G0');
  await expect(g0.locator('.ph-label')).toHaveText('G0');
});

// El centro del cuadro de un arco cae en el hueco del anillo: se hace clic sobre su etiqueta.
const clickPhase = async (page, ph) => {
  const b = await box(page, `svg.ring g.ph[data-phase=${ph}] .ph-label`);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};

test('clic en cada fase abre su diapositiva y su subtema', async ({ page }) => {
  test.setTimeout(30000);
  const cases = { g1: ['#slide-3-g1', 'Fase G1'], s: ['#slide-3-s', 'Fase S'], g2: ['#slide-3-g2', 'Fase G2'], g0: ['#slide-2-g0', 'G0'] };
  for (const [ph, [hash, label]] of Object.entries(cases)) {
    await open(page, '#slide-0');
    await page.waitForTimeout(1800);
    await clickPhase(page, ph);
    expect(await page.evaluate(() => location.hash), ph).toBe(hash);
    await expect(selectedSub(page), ph).toContainText(label);
  }
  await open(page, '#slide-0');
  await page.waitForTimeout(1800);
  await clickPhase(page, 'm');
  await expect(page.locator('.slide[data-id=fase-m]')).toBeVisible();
});

test('G0: al pasar el cursor se describe y por teclado se abre', async ({ page }) => {
  await open(page, '#slide-0');
  const ring = page.locator('svg.ring');
  await page.locator('svg.ring g.ph[data-phase=g0]').hover();
  await expect(ring).toHaveAttribute('data-active', 'g0');
  await expect(page.locator('.rc-title')).toContainText('G0');
  await page.mouse.move(5, 400);
  await expect(ring).not.toHaveAttribute('data-active', /.+/);
  await page.locator('svg.ring g.ph[data-phase=g0]').focus();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => location.hash)).toBe('#slide-2-g0');
});

for (const [w, h] of [[1280, 720], [1024, 600], [800, 900]]) {
  test(`G0 queda dentro de la pantalla (${w}x${h})`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, '#slide-0');
    await page.waitForTimeout(1800); // termina la animación de entrada
    const b = await box(page, 'svg.ring g.ph[data-phase=g0]');
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(w);
    expect(b.y + b.height).toBeLessThanOrEqual(h);
  });
}

// ---------- 2. Contador de temas revisados ----------
const reviewed = page => page.locator('#reviewed');

test('el contador de temas revisados empieza en 0/8', async ({ page }) => {
  await open(page, '#slide-0');
  await expect(reviewed(page)).toContainText('0/8');
  expect(await reviewed(page).getAttribute('title')).toMatch(/revisados/i);
  await open(page, '#slide-5');
  await expect(reviewed(page)).toContainText('0/8'); // un subtema visto de 4: aún no está revisado
});

test('un tema cuenta como revisado al ver todos sus subtemas', async ({ page }) => {
  await open(page, '#slide-5');
  for (const t of ['Intra-S', 'G2/M']) await page.locator('button.sub', { hasText: t }).click();
  await expect(reviewed(page)).toContainText('0/8');
  await page.locator('button.sub', { hasText: 'Huso mitótico' }).click();
  await expect(reviewed(page)).toContainText('1/8');
});

test('glosario y bibliografía cuentan al visitarlas', async ({ page }) => {
  await open(page, '#slide-8');
  await expect(reviewed(page)).toContainText('1/8');
  await open(page, '#slide-9');
  await expect(reviewed(page)).toContainText('2/8');
});

test('subtemas vistos se marcan y el índice muestra el avance por tema', async ({ page }) => {
  await open(page, '#slide-5');
  await expect(page.locator('button.sub.is-seen')).toHaveCount(1);
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await expect(page.locator('button.sub.is-seen')).toHaveCount(2);
  await expect(page.locator('button.sub', { hasText: 'G2/M' })).not.toHaveClass(/is-seen/);
  await open(page, '#slide-1');
  const card = page.locator('.toc li[data-id=checkpoints]');
  await expect(card).toHaveAttribute('data-progress', '2/4');
  await expect(card.locator('.toc-badge')).toHaveText('2/4');
  await expect(page.locator('.review-summary')).toContainText('0 de 8');
  await open(page, '#slide-5');
  for (const t of ['G2/M', 'Huso mitótico']) await page.locator('button.sub', { hasText: t }).click();
  await open(page, '#slide-1');
  await expect(card).toHaveAttribute('data-progress', '✓');
  await expect(page.locator('.review-summary')).toContainText('1 de 8');
});

test('el progreso persiste al recargar y se puede reiniciar', async ({ page }) => {
  await open(page, '#slide-5');
  await page.locator('button.sub', { hasText: 'G2/M' }).click();
  await open(page, '#slide-1');
  await page.reload();
  await expect(page.locator('.toc li[data-id=checkpoints]')).toHaveAttribute('data-progress', '2/4');
  await page.locator('#reset-progress').click();
  await expect(page.locator('.toc li[data-progress]')).toHaveCount(0);
  await expect(reviewed(page)).toContainText('0/8');
  await page.reload();
  await expect(page.locator('.toc li[data-progress]')).toHaveCount(0);
});

test('sin localStorage o con JSON corrupto la app sigue funcionando', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new Error('bloqueado'); };
    Storage.prototype.getItem = () => { throw new Error('bloqueado'); };
  });
  await open(page, '#slide-5');
  await page.locator('button.sub', { hasText: 'Intra-S' }).click();
  await expect(page.locator('button.sub.is-seen')).toHaveCount(2);
  expect(errors).toEqual([]);
  const p2 = await page.context().newPage();
  const errors2 = [];
  p2.on('pageerror', e => errors2.push(String(e)));
  await p2.addInitScript(() => localStorage.setItem('ciclo-celular:progress:v1', '{no es json'));
  await p2.goto(URL + '#slide-1');
  await expect(p2.locator('.toc li')).toHaveCount(8);
  await expect(p2.locator('#reviewed')).toContainText('0/8');
  expect(errors2).toEqual([]);
});

// ---------- 3. Glosario: palabras subrayadas con definición ----------
test('el resaltado no altera el texto ni toca enlaces ni encabezados', async ({ page }) => {
  await open(page, '#slide-0');
  const r = await page.evaluate(() => {
    const bad = []; let terms = 0;
    for (const s of SLIDES.filter(s => s.subtopics)) for (const t of s.subtopics) {
      const a = document.createElement('div'); a.innerHTML = t.html;
      const b = document.createElement('div'); b.innerHTML = t.html;
      highlightTerms(b);
      terms += b.querySelectorAll('button.term').length;
      if (a.textContent !== b.textContent) bad.push(s.id + '/' + t.id + ': texto distinto');
      if (b.querySelector('a .term, th .term, button button')) bad.push(s.id + '/' + t.id + ': término en lugar prohibido');
    }
    return { bad, terms };
  });
  expect(r.bad).toEqual([]);
  expect(r.terms).toBeGreaterThan(5);
});

test('los términos aparecen subrayados en el panel', async ({ page }) => {
  await open(page, '#slide-3-s');
  await expect(page.locator('.panel button.term[data-term=adn]')).toHaveCount(1);
  await expect(page.locator('.panel button.term[data-term=cromatidas]')).toHaveCount(1);
  const deco = await page.locator('.panel button.term').first().evaluate(b => getComputedStyle(b).borderBottomStyle);
  expect(deco).toBe('dotted');
});

test('clic en un término abre su definición; Esc la cierra devolviendo el foco', async ({ page }) => {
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

test('la definición queda dentro de la pantalla', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await open(page, '#slide-3-s');
  await page.waitForTimeout(900);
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

test('sin términos en glosario ni bibliografía; en tablas solo en celdas de datos', async ({ page }) => {
  for (const h of ['#slide-8', '#slide-9']) {
    await open(page, h);
    await expect(page.locator('button.term')).toHaveCount(0);
  }
  await open(page, '#slide-6');
  await expect(page.locator('th button.term')).toHaveCount(0);
  await expect(page.locator('td button.term').first()).toBeVisible();
});

test('la tabla del glosario sale de GLOSSARY y conserva sus definiciones', async ({ page }) => {
  await open(page, '#slide-8');
  const g = await page.evaluate(() => GLOSSARY.map(x => [x.label, x.def]));
  expect(g.length).toBe(8);
  const rows = await page.locator('.panel tbody tr').evaluateAll(trs => trs.map(tr => [...tr.children].map(td => td.textContent)));
  expect(rows).toEqual(g);
});

test('el modo oscuro mantiene legible la definición', async ({ page }) => {
  await open(page, '#slide-3-s');
  await page.locator('#theme').click();
  await page.locator('button.term[data-term=adn]').click();
  const c = await page.locator('#term-pop').evaluate(p => { const s = getComputedStyle(p); return [s.backgroundColor, s.color]; });
  expect(c[0]).not.toBe(c[1]);
  expect(c[0]).not.toBe('rgba(0, 0, 0, 0)');
});
