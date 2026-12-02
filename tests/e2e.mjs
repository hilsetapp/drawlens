import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const base = 'http://127.0.0.1:4179';
const viteCli = resolve('node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [viteCli, '--host', '127.0.0.1', '--port', '4179', '--strictPort', '--base', '/'], { stdio: 'ignore' });
let browser;
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(base); if (r.ok) { ready = true; break; } } catch { /* server is still starting */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'Vite dev server should start');
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage(); const errors = []; const consoleErrors = []; const failedRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', request => failedRequests.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText}`));

  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Number(document.querySelector('#draw-calls')?.textContent) > 0);
  assert.equal(await page.title(), 'Drawlens — see what\'s really in your scene');
  assert.equal(await page.locator('#uniform-pulse').count(), 1, 'demo should expose shader uniform controls');
  assert.ok(Number((await page.locator('#triangles').textContent()).replaceAll(',', '')) > 0, 'triangle counter should update');
  await page.locator('#uniform-pulse').evaluate(element => { element.value = '2.25'; element.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.locator('#copy-values').click();
  const copied = await page.evaluate(async () => JSON.parse(await navigator.clipboard.readText()));
  assert.equal(copied.uniforms.uPulse, 2.25, 'copy should reflect the changed shader uniform');
  await page.locator('#heat-toggle').click();
  assert.equal(await page.locator('#uniform-pulse').count(), 1, 'heatmap must not replace the editable material in the inspector');
  await page.locator('.tab[data-tab="gpu"]').click();
  assert.ok(Number(await page.locator('#gpu-draws').textContent()) > 0, 'GPU tab should show renderer draw calls');
  await page.locator('#language').selectOption('ru');
  assert.equal(await page.locator('[data-i="hierarchy"]').textContent(), 'ИЕРАРХИЯ');
  await page.locator('#language').selectOption('es');
  assert.equal(await page.locator('[data-i="hierarchy"]').textContent(), 'JERARQUÍA');
  await page.locator('#language').selectOption('zh');
  assert.equal(await page.locator('[data-i="hierarchy"]').textContent(), '层级');
  await page.locator('#language').selectOption('en');
  const viewport = await page.locator('#viewport').boundingBox();
  await page.locator('#viewport').click({ position: { x: viewport.width / 2, y: viewport.height / 2 } });
  assert.equal(await page.locator('#selection-status').textContent(), 'Core', 'canvas clicks should pick a mesh');
  await page.locator('#tree').getByRole('button', { name: /Orbit/ }).click();
  assert.equal(await page.locator('#selection-status').textContent(), 'Orbit');

  for (const width of [320, 360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `no horizontal overflow at ${width}px`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.rail-btn').first().click();
  await page.waitForTimeout(300);
  assert.match(await page.locator('.tree-panel').evaluate(element => getComputedStyle(element).transform), /matrix\(1, 0, 0, 1, 0, 0\)/, 'mobile hierarchy control should open the tree');
  await page.locator('#close-btn').click();
  assert.equal(await page.locator('.inspector-panel').isVisible(), false, 'inspector close control should work on mobile');
  await page.keyboard.press('h');
  assert.equal(await page.locator('.inspector-panel').isVisible(), true, 'H should reopen the inspector');

  await page.goto(`${base}/examples/host.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-drawlens-host]', { state: 'attached', timeout: 8000 }).catch(async () => {
    const title = await page.title(); const body = await page.locator('body').innerText().catch(() => '');
    throw new Error(`Embed did not mount. title=${title}; body=${body}; pageErrors=${errors.join(' | ')}; consoleErrors=${consoleErrors.join(' | ')}; failedRequests=${failedRequests.join(' | ')}`);
  });
  assert.equal(await page.evaluate(() => typeof window.Drawlens?.attach), 'function', 'standalone IIFE should export Drawlens.attach');
  assert.ok(await page.locator('[data-drawlens-host]').isVisible(), 'compact HUD host should be visible');
  assert.deepEqual(errors, [], 'demo and embed should not throw page errors');
  console.log('Drawlens browser checks passed.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
