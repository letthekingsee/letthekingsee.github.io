// Pictures of every screen with the mock-shaped sample (mock-sample.mjs), at phone size and on a computer, into
// tests/e2e/shots/look-*.png: for comparing by eye with docs/mockups/computer-2026-12-15/. No checks: run.mjs has those.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mockSample } from './mock-sample.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SHOTS = path.join(ROOT, 'tests/e2e/shots');
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const URL_ = `http://127.0.0.1:${server.address().port}/index.html`;
fs.mkdirSync(SHOTS, { recursive: true });

const browser = await pw.chromium.launch();
try {
  for (const [name, viewport, scale] of [['phone', { width: 390, height: 844 }, 2], ['computer', { width: 1280, height: 800 }, 1]]) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale, serviceWorkers: 'block', hasTouch: name === 'phone' });
    await ctx.route('https://api.github.com/**', (r) => r.fulfill({ status: 401, body: '{}' }));
    const page = await ctx.newPage();
    await page.addInitScript((data) => { if (!localStorage.getItem('runway_v1')) localStorage.setItem('runway_v1', JSON.stringify(data)); }, mockSample());
    await page.goto(URL_);
    await page.waitForTimeout(700);
    const shot = (what) => page.screenshot({ path: path.join(SHOTS, `look-${name}-${what}.png`) });
    for (const tab of ['runway', 'bills', 'income', 'priority', 'floor']) {
      await page.click(`#tabbar .tab[data-screen="${tab}"]`);
      if (tab === 'bills') { await page.click('#bills-pending .item .row'); }
      await shot(tab);
    }
    await page.click('#menuBtn'); await shot('menu'); await page.click('#menuBtn');
    await page.click('#tabbar .tab[data-screen="bills"]');
    await page.click('#addBillBtn'); await shot('bill-form'); await page.click('#f-bill-cancel');
    await page.click('#bills-pending .item .row'); await page.click('[data-act="pay-full"]'); await shot('paid-sheet'); await page.click('#f-paybill-cancel');
    await page.click('#btnReset'); await shot('ask'); await page.click('#f-ask-no');
    await page.click('#tabbar .tab[data-screen="priority"]');
    await page.click('#debts-list .item .row'); await shot('debt-open');
    await page.click('#menuBtn'); await page.click('#btnCrew'); await page.waitForSelector('#f-crew-token'); await shot('crew-sheet');
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log('Pictures are in tests/e2e/shots/look-*.png');
