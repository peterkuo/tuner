import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { isAllowedPreviewFile } from './preview.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png'
};

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(new URL('../version.js', import.meta.url), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target),
    fetch(target + 'version.js'),
    fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const viewports = [
    { name: 'desktop', width: 1280, height: 800 },
    { name: 'mobile', width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      page.on('console', msg => { if (msg.type() === 'error') failures.push(`[${vp.name}] console.error: ${msg.text()}`); });
      page.on('pageerror', err => failures.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on('response', res => { if (res.status() >= 400) failures.push(`[${vp.name}] HTTP ${res.status()}: ${res.url()}`); });
      await page.goto(url, { waitUntil: 'networkidle' });
      const check = await page.evaluate(() => {
        const mic = document.getElementById('mic')?.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          micOk: Boolean(mic && mic.width >= 44 && mic.height >= 44 && mic.bottom <= window.innerHeight + 1)
        };
      });
      if (check.overflow) failures.push(`[${vp.name}] horizontal overflow detected`);
      if (!check.micOk) failures.push(`[${vp.name}] #mic missing, small or clipped`);

      if (vp.name === 'desktop') {
        await page.click('#plus');
        await page.reload({ waitUntil: 'networkidle' });
        const refAfter = await page.textContent('#reference');
        if (refAfter?.trim() !== '441') failures.push(`[desktop] A4 persistence failed: got ${refAfter}`);

        await page.evaluate(() => localStorage.setItem('webTuner.prefs', '{bad-json'));
        await page.reload({ waitUntil: 'networkidle' });
        if ((await page.textContent('#reference'))?.trim() !== '441') {
          failures.push('[desktop] corrupt prefs did not fall back safely');
        }

        await page.keyboard.press('?');
        const opened = await page.evaluate(() => document.querySelector('dialog')?.open === true);
        if (!opened) failures.push('[desktop] ? shortcut did not open Help');
        await page.click('#share');
        await page.keyboard.press('Escape');
        const closed = await page.evaluate(() => document.querySelector('dialog')?.open === false);
        if (!closed) failures.push('[desktop] Escape did not close Help');
      }
      await context.close();
    }

    const offlineContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const offlinePage = await offlineContext.newPage();
    offlinePage.on('console', msg => { if (msg.type() === 'error') failures.push(`[offline] console.error: ${msg.text()}`); });
    offlinePage.on('pageerror', err => failures.push(`[offline] pageerror: ${err.message}`));
    await offlinePage.goto(new URL('../offline.html', import.meta.url).href, { waitUntil: 'load' });
    const offlineOverflow = await offlinePage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (offlineOverflow) failures.push('[offline] horizontal overflow detected');
    await offlineContext.close();
  } finally {
    await browser.close();
    server.closeAllConnections?.();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844) + file:// offline, 0 errors, 0 overflow, prefs/shortcuts ok');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
