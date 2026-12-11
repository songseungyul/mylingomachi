// Browser check of the links the Mylingo app opens:
//   ?trip=lifeN&dialogue=ja-uNN-dK (English: ?trip=engN&dialogue=en-uNN-d1) → that place, with the conversation marked in the
//   open to-do list; tapping it walks to the person and opens that conversation
//   (even when they have others first).
//
//   npm run dev
//   npm run e2e:link -- http://localhost:5173/
//
// Screenshots go to e2e-out/. Exits non-zero on any failure or page error.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const url = args[0] && !args[0].startsWith('--') ? args[0] : 'http://localhost:5173/';
const out = 'e2e-out';
mkdirSync(out, { recursive: true });

// trip, dialogue, place index, person
const cases = [
  ['life1', 'ja-u01-d1', 0, 'bump'],
  ['life3', 'ja-u34-d1', 0, 'phone'], // a phone call
  ['life4', 'ja-u60-d1', 7, 'staff'],
  ['life4', 'ja-u65-d2', 8, 'coworker'], // their second conversation
  ['eng1', 'en-u05-d1', 3, 'friend'], // English: ?trip=engN
  ['eng1', 'en-u11-d1', 1, 'front'], // their second conversation
  ['eng3', 'en-u26-d1', 0, 'phone'], // a phone call
  ['eng4', 'en-u47-d1', 4, 'seatmate'], // on the plane
];

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const errors = [];
let failed = false;

try {
  for (const [trip, dialogue, chapter, npc] of cases) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.evaluateOnNewDocument(() => (window.__machiFast = true));
    await page.emulate({
      viewport: { width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
      userAgent: 'Mozilla/5.0 (Linux; Android 15) Mobile',
    });
    await page.goto(`${url}?trip=${trip}&dialogue=${dialogue}`, { waitUntil: 'networkidle0' });
    try {
      await page.waitForFunction((c) => window.__machi?.chapter() === c && document.querySelector('#travel.hidden'), { timeout: 20000, polling: 100 }, chapter);
      const at = await page.evaluate(() => [window.__machi.trip(), window.__machi.chapter()]);
      if (at[0] !== trip || at[1] !== chapter) throw new Error(`opened ${at.join(' #')}, wanted ${trip} #${chapter}`);
      const marked = await page.$eval('#quest-list li.target', (e) => e.textContent).catch(() => null);
      if (!marked) throw new Error('no conversation marked in the to-do list');
      if (!(await page.$eval('#quests', (e) => e.open))) throw new Error('to-do list is closed');
      await page.screenshot({ path: `${out}/link-${dialogue}.png` });
      // a toast may cover the list for a moment on arrival (like a player, wait it out)
      await page.waitForSelector('#toast.hidden', { timeout: 5000 });
      // tapping the marked line walks there and starts talking
      await page.click('#quest-list li.target');
      await page.waitForSelector('#dialogue:not(.hidden)', { timeout: 20000 });
      const title = await page.$eval('#dlg-title', (e) => e.textContent);
      const wanted = marked.split(' · ').slice(1).join(' · ');
      if (!title.endsWith(wanted)) throw new Error(`talking about “${title}”, wanted “${wanted}”`);
      console.log(`ok  ${trip}&dialogue=${dialogue} → #${chapter} ${npc}: ${title}`);
    } catch (e) {
      failed = true;
      await page.screenshot({ path: `${out}/link-${dialogue}-fail.png` });
      console.log(`FAIL ${trip}&dialogue=${dialogue}: ${e.message}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
if (errors.length) console.log('page errors:\n ', errors.join('\n  '));
process.exit(failed || errors.length ? 1 : 0);
