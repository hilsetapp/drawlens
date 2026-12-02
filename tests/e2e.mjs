import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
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
  assert.equal(await page.locator('.repo-link').getAttribute('href'), 'https://github.com/hilsetapp/drawlens');
  await page.locator('.tab[data-tab="material"]').click();
  await page.locator('#material-file').setInputFiles({ name: 'custom.drawlens-material.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ format: 'drawlens-material', name: 'CI preset', color: '#12abef', roughness: 0.37, metalness: 0.81 })) });
  await page.waitForFunction(() => document.querySelector('#color-input')?.value.toLowerCase() === '#12abef');
  assert.equal(await page.locator('#roughness').inputValue(), '0.37');
  const presetDownloadPromise = page.waitForEvent('download');
  await page.locator('#save-material').click();
  const presetDownload = await presetDownloadPromise;
  const savedPreset = JSON.parse(await readFile(await presetDownload.path(), 'utf8'));
  assert.equal(savedPreset.color, '#12abef');
  assert.equal(savedPreset.roughness, 0.37);
  await page.locator('#model-files').setInputFiles([
    { name: 'ci-upload.obj', mimeType: 'text/plain', buffer: Buffer.from('mtllib ci-upload.mtl\no UploadedMesh\nv 0 0 0\nv 1 0 0\nv 0 1 0\nusemtl ImportedBlue\nf 1 2 3\n') },
    { name: 'ci-upload.mtl', mimeType: 'text/plain', buffer: Buffer.from('newmtl ImportedBlue\nKd 0.2 0.4 0.8\nNs 40\n') }
  ]);
  await page.getByRole('button', { name: /UploadedMesh/ }).waitFor({ state: 'visible' });
  assert.ok(Number((await page.locator('#triangles').textContent()).replaceAll(',', '')) > 0, 'imported OBJ geometry should be rendered');
  assert.equal(await page.locator('#shininess').inputValue(), '40', 'OBJ/MTL material parameters should be editable');
  await page.locator('#material-file').setInputFiles({ name: 'phong.drawlens-material.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ color: '#cc22aa', shininess: 18 })) });
  await page.waitForFunction(() => document.querySelector('#color-input')?.value.toLowerCase() === '#cc22aa');
  assert.equal(await page.locator('#shininess').inputValue(), '18', 'material preset should update imported MTL shininess');
  const positions = Buffer.alloc(36); [0,0,0, 1,0,0, 0,1,0].forEach((value, index) => positions.writeFloatLE(value, index * 4));
  const indices = Buffer.from([0,0, 1,0, 2,0]);
  const gltfBytes = Buffer.concat([positions, indices]);
  const gltf = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'GltfTestMesh', mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }], buffers: [{ uri: `data:application/octet-stream;base64,${gltfBytes.toString('base64')}`, byteLength: gltfBytes.length }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36, target: 34962 }, { buffer: 0, byteOffset: 36, byteLength: 6, target: 34963 }], accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0,0,0], max: [1,1,0] }, { bufferView: 1, componentType: 5123, count: 3, type: 'SCALAR' }] };
  await page.locator('#model-files').setInputFiles({ name: 'ci-gltf.gltf', mimeType: 'model/gltf+json', buffer: Buffer.from(JSON.stringify(gltf)) });
  await page.getByRole('button', { name: /GltfTestMesh/ }).waitFor({ state: 'visible' });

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
