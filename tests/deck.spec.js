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
