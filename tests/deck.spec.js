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
