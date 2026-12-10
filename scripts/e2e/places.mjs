// Screenshots of every place (PC and phone size) for checking how they look.
//
//   npm run dev
//   npm run shots -- http://localhost:5173/                              (Fukuoka, all 10 places)
//   npm run shots -- http://localhost:5173/ --trip chicago               (Chicago, all 9 places)
//   npm run shots -- http://localhost:5173/ --trip life3                 (일본 생활 섹션 3; life1..life4)
//   npm run shots -- http://localhost:5173/ --trip chicago --only 2,3 --pc   (some places, PC size only)
//
// Writes e2e-out/place-N.png and e2e-out/mobile-place-N.png (Chicago:
// chicago-place-N.png ...). Exits non-zero on page errors.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const url = args[0] && !args[0].startsWith('--') ? args[0] : 'http://localhost:5173/';
const trip = flag('--trip') ?? 'fukuoka';
const counts = { fukuoka: 10, chicago: 9, life1: 4, life2: 5, life3: 8, life4: 9 };
const count = counts[trip] ?? 10;
const only = flag('--only')?.split(',').map(Number) ?? [...Array(count).keys()];
const sizes = args.includes('--pc') ? [false] : args.includes('--mobile') ? [true] : [false, true];
const prefix = trip === 'fukuoka' ? '' : `${trip}-`;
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
  for (const mobile of sizes) {
    for (const chapter of only) {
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
      await page.goto(`${url}?trip=${trip}&chapter=${chapter}`, { waitUntil: 'networkidle0' });
      await page.waitForFunction((c) => window.__machi?.chapter() === c && document.querySelector('#travel.hidden'), { timeout: 20000 }, chapter);
      await new Promise((r) => setTimeout(r, 1500));
      await page.screenshot({ path: `${out}/${mobile ? 'mobile-' : ''}${prefix}place-${chapter}.png` });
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
console.log(`ok: e2e-out/${prefix}place-*.png`);
