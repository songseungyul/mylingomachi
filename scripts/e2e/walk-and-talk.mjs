// Browser check: walk to the passer-by, talk, answer every turn, return to
// the town. Drives the installed Chrome (no browser download).
//
//   npm run dev                       (or: npm run build && npx vite preview)
//   npm run e2e -- http://localhost:5173/
//
// Screenshots go to e2e-out/. Exits non-zero on any page error.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5173/';
const mobile = process.argv.includes('--mobile');
const out = 'e2e-out';
mkdirSync(out, { recursive: true });

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = (name) => page.screenshot({ path: `${out}/${mobile ? 'mobile-' : ''}${name}.png` });
const talkVisible = () => !document.getElementById('talk-button').classList.contains('hidden');

try {
  if (mobile) {
    await page.emulate({
      viewport: { width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
      userAgent: 'Mozilla/5.0 (Linux; Android 15) Mobile',
    });
  } else {
    await page.setViewport({ width: 1280, height: 800 });
  }
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#loading', { hidden: true, timeout: 15000 });
  await new Promise((r) => setTimeout(r, 1200));
  await shot('1-town');

  // the passer-by stands a few tiles right of the start point
  if (mobile) {
    await page.touchscreen.tap(333, 510);
  } else {
    await page.keyboard.down('ArrowRight');
  }
  // headless frame rates vary: walk until someone is in reach
  await page.waitForFunction(talkVisible, { timeout: 8000, polling: 50 });
  if (!mobile) await page.keyboard.up('ArrowRight');
  await new Promise((r) => setTimeout(r, 1200));
  await shot('2-near');
  console.log('near:', await page.$eval('#talk-button', (b) => b.textContent));

  if (mobile) await page.tap('#talk-button');
  else await page.keyboard.press('Space');
  await page.waitForSelector('#dialogue:not(.hidden)', { timeout: 5000 });
  console.log('dialogue:', await page.$eval('#dlg-title', (e) => e.textContent));

  for (let turn = 1; turn < 20; turn++) {
    const state = await page
      .waitForFunction(() => (document.querySelector('.options') ? 'ask' : document.querySelector('.summary') ? 'end' : null), {
        timeout: 30000,
        polling: 200,
      })
      .then((h) => h.jsonValue());
    if (state === 'end') break;
    if (turn === 1) await shot('3-ask');
    await page.click('.option');
    await page.click('.primary');
    await page.waitForSelector('.feedback', { timeout: 5000 });
    if (turn === 1) await shot('4-feedback');
    console.log(`turn ${turn}:`, await page.$eval('.feedback-title', (e) => e.textContent));
    await page.click('.feedback .primary');
  }
  await shot('5-summary');
  console.log('summary:', await page.$eval('.summary-score', (e) => e.textContent));
  await page.click('.summary .primary');
  await new Promise((r) => setTimeout(r, 500));
  console.log('progress:', await page.$eval('#progress', (e) => e.textContent));
  await shot('6-back');
} finally {
  await browser.close();
}

if (errors.length) {
  console.error('page errors:', errors);
  process.exit(1);
}
console.log('ok, no page errors');
