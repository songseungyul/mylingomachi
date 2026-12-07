// Screenshots of every place (PC and phone size) for checking how they look.
//
//   npm run dev
//   npm run shots -- http://localhost:5173/
//
// Writes e2e-out/place-N.png and e2e-out/mobile-place-N.png. Exits non-zero on page errors.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5173/';
const out = 'e2e-out';
mkdirSync(out, { recursive: true });
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const errors = [];
try {
  for (const mobile of [false, true]) {
    for (let chapter = 0; chapter < 10; chapter++) {
      const page = await browser.newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.evaluateOnNewDocument(() => (window.__machiFast = true));
      if (mobile) {
        await page.emulate({
          viewport: { width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
          userAgent: 'Mozilla/5.0 (Linux; Android 15) Mobile',
        });
      } else {
        await page.setViewport({ width: 1280, height: 800 });
      }
      await page.goto(`${url}?chapter=${chapter}`, { waitUntil: 'networkidle0' });
      await page.waitForFunction((c) => window.__machi?.chapter() === c && document.querySelector('#travel.hidden'), { timeout: 20000 }, chapter);
      await new Promise((r) => setTimeout(r, 1500));
      await page.screenshot({ path: `${out}/${mobile ? 'mobile-' : ''}place-${chapter}.png` });
      await page.close();
    }
  }
} finally {
  await browser.close();
}
if (errors.length) {
  console.error('page errors:', errors);
  process.exit(1);
}
console.log('ok: e2e-out/place-*.png');
