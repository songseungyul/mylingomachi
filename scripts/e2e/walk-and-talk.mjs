// Browser check of a whole trip: title → mic check → every place → ending, and
// screenshots of each place.
//   Fukuoka (Japanese): airport (3 talks) → rental car (2) → sushi (2) → Airbnb (1) →
//   Yufuin (3) → golf (2) → Fukuoka Tower (2) → seaside restaurant (3) → Tenjin (5) → izakaya (1)
//   Chicago (English, --trip chicago): O'Hare (4) → Hyatt (2) → Millennium Park (3) →
//   river cruise (2) → registration (2) → expo (2) → session (2) → Skydeck (2) → departure (2) Walks by tapping people and the exit like a player would. Answers
// out loud through a stand-in for the browser's speech recognizer that
// "hears" the expected phrase (once, it mishears first, to check retrying).
// Drives the installed Chrome (no browser download).
//
//   npm run dev
//   npm run e2e -- http://localhost:5173/                   (PC screen)
//   npm run e2e:mobile                                       (phone screen, touch)
//   npm run e2e -- http://localhost:5173/ --trip chicago     (the English trip)
//   npm run e2e -- http://localhost:5173/ --trip life1       (일본 생활 섹션 1~4: life1..life4, every conversation)
//
// Screenshots go to e2e-out/. Exits non-zero on any page error.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const url = args[0] && !args[0].startsWith('--') ? args[0] : 'http://localhost:5173/';
const mobile = args.includes('--mobile');
const tripId = args.includes('--trip') ? args[args.indexOf('--trip') + 1] : 'fukuoka';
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
const shot = (name) => page.screenshot({ path: `${out}/${mobile ? 'mobile-' : ''}${tripId === 'fukuoka' ? '' : `${tripId}-`}${name}.png` });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await page.evaluateOnNewDocument(() => {
  window.__machiFast = true;
  window.__e2eMiss = 0;
  // stand-in recognizer: hears whatever the current turn expects
  class FakeRecognition {
    start() {
      setTimeout(() => {
        const expect = document.querySelector('[data-expect]')?.dataset.expect ?? (document.querySelector('.trip-option.on')?.textContent?.includes('영어') ? 'hello' : 'こんにちは');
        const said = window.__e2eMiss > 0 ? (window.__e2eMiss--, 'えーと') : expect;
        this.onresult?.({ resultIndex: 0, results: { length: 1, 0: { isFinal: true, length: 1, 0: { transcript: said } } } });
        this.onspeechend?.();
        this.onend?.();
      }, 120);
    }
    stop() {}
    abort() {}
  }
  window.SpeechRecognition = FakeRecognition;
});

async function tap(x, y) {
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/** Tap a person until the conversation opens (walking there first). */
async function talkTo(id) {
  const name = await page.$eval(`.npc-tag[data-npc="${id}"]`, (e) => e.lastElementChild.textContent.replace(/ \d+\/\d+$/, ''));
  await sleep(1200); // let the camera settle back after the last conversation
  for (let attempt = 0; attempt < 4; attempt++) {
    const p = await page.evaluate((id) => window.__machi.npcScreen(id), id);
    const vw = page.viewport().width;
    const vh = page.viewport().height;
    // in view, and not under the place card / buttons (a tap there would hit the HUD)
    const inView =
      p.x > 40 && p.x < vw - 40 && p.y > 140 && p.y < vh - 120 &&
      (await page.evaluate((x, y) => !document.elementFromPoint(x, y)?.closest('.hud, button, details'), p.x, p.y));
    if (inView && attempt < 2) await tap(p.x, p.y);
    else {
      // too far to see: pick them in the to-do list, which walks there
      await page.evaluate(() => (document.getElementById('quests').open = true));
      const items = await page.$$('#quest-list li:not(.done)');
      for (const li of items) {
        if ((await li.evaluate((e) => e.textContent)).includes(name)) {
          await li.click();
          break;
        }
      }
      await page.evaluate(() => (document.getElementById('quests').open = false));
    }
    const opened = await page
      .waitForSelector('#dialogue:not(.hidden)', { timeout: 15000 })
      .then(() => true)
      .catch(() => false);
    if (opened) {
      const title = await page.$eval('#dlg-title', (e) => e.textContent);
      if (!title.startsWith(name)) throw new Error(`wanted ${name}, but talking to: ${title}`);
      return;
    }
  }
  throw new Error(`could not start talking to ${id}`);
}

/** Answer every turn until the summary, then go back to the place. */
async function finishDialogue(label) {
  console.log(`  ${label}:`, await page.$eval('#dlg-title', (e) => e.textContent));
  let shots = 0;
  for (let step = 0; step < 80; step++) {
    const state = await page
      .waitForFunction(
        () =>
          document.querySelector('.summary')
            ? 'end'
            : document.querySelector('.feedback')
              ? 'feedback'
              : document.querySelector('.say-card')
                ? 'say'
                : document.querySelector('.options')
                  ? 'choose'
                  : null,
        { timeout: 30000, polling: 100 },
      )
      .then((h) => h.jsonValue());
    if (state === 'end') break;
    if (state === 'say') {
      if (shots++ === 0) await shot(`${label}-say`);
      await page.click('.mic-button').catch(() => undefined);
      await page.waitForFunction(() => !document.querySelector('.say-card') || document.querySelector('.mic-status.bad'), { timeout: 8000, polling: 100 });
      const bad = await page.$('.mic-status.bad');
      if (bad) console.log('    misheard, retry:', await bad.evaluate((e) => e.textContent.slice(0, 40)));
    } else if (state === 'feedback') {
      await page.click('.feedback .primary');
    } else if (state === 'choose') {
      await page.click('.option');
      await page.click('.dlg-panel > .primary');
    }
  }
  await shot(`${label}-summary`);
  console.log('    ', await page.$eval('.summary-score', (e) => e.textContent), '·', await page.$eval('.summary-sub', (e) => e.textContent));
  await page.click('.summary .primary');
  await page.waitForSelector('#dialogue.hidden', { timeout: 5000 });
}

async function waitPlace(chapter) {
  await page.waitForFunction((c) => window.__machi?.chapter() === c && document.querySelector('#travel.hidden'), { timeout: 20000, polling: 100 }, chapter);
  if (tripId !== 'night' && await page.$('#door-button:not(.hidden)')) {
    await page.click('#door-button');
    await page.waitForFunction(() => document.querySelector('#door-button').textContent.includes('들어가기'));
  }
  await sleep(1200);
}

async function leave(label) {
  await sleep(1500); // let the camera settle back after the conversation
  // the place we are leaving, read once: a long walk may finish after a retry has started
  const before = await page.evaluate(() => window.__machi.chapter());
  for (let attempt = 0; attempt < 4; attempt++) {
    if (await page.evaluate((b) => window.__machi.chapter() !== b, before)) return;
    const p = await page.evaluate(() => window.__machi.exitScreen());
    const vw = page.viewport().width;
    const vh = page.viewport().height;
    if (attempt === 0 && p.x > 40 && p.x < vw - 40 && p.y > 140 && p.y < vh - 120) await tap(p.x, p.y);
    else {
      // out of sight (or the tap did not get there): the to-do list's way-out line walks there
      await page.evaluate(() => (document.getElementById('quests').open = true));
      await page.click('#quest-list li.exit-item');
      await page.evaluate(() => (document.getElementById('quests').open = false));
    }
    const moved = await page
      .waitForFunction((b) => window.__machi.chapter() !== b || !document.querySelector('#ending.hidden'), { timeout: 25000, polling: 100 }, before)
      .then(() => true)
      .catch(() => false);
    if (moved) return;
    await shot(`leave-${label}-${attempt}`);
    const btn = await page.$('#exit-button:not(.hidden):not([disabled])');
    if (btn) {
      await btn.click();
      return;
    }
  }
  throw new Error(`could not leave via ${label}`);
}

/** One stop: talk to these people (in order), then leave. */
async function stop(n, chapter, label, ids) {
  console.log(`${n} ${label}`);
  await waitPlace(chapter);
  await shot(`${n}-${label}`);
  for (const id of ids) {
    await talkTo(id);
    await finishDialogue(`${n}-${id}`);
  }
}

try {
  if (mobile) {
    await page.emulate({
      viewport: { width: 412, height: 915, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
      userAgent: 'Mozilla/5.0 (Linux; Android 15) Mobile',
    });
  } else {
    await page.setViewport({ width: 1280, height: 800 });
  }
  const startUrl = new URL(url);
  if (tripId === 'night') startUrl.searchParams.set('practice', '1');
  await page.goto(startUrl.href, { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('#title:not(.hidden)', { timeout: 15000 });
  if (tripId !== 'fukuoka') {
    // pick the trip on the title screen, as a player would
    await page.click(`.trip-option[data-trip="${tripId}"]`);
    await page.waitForFunction((t) => window.__machi?.trip() === t, { timeout: 5000 }, tripId);
  }
  await page.click('#mic-test');
  await page.waitForSelector('.mic-test-result.good', { timeout: 5000 });
  console.log('mic check:', await page.$eval('#mic-test-result', (e) => e.textContent));
  await shot('0-title');
  await page.click('#start-button');

  if (tripId === 'chicago') {
    await page.evaluate(() => (window.__e2eMiss = 1));
    await stop(1, 0, 'ohare', ['officer', 'customs', 'bagclaim', 'taxi']);
    await leave('ohare');
    await stop(2, 1, 'hyatt', ['front', 'concierge']);
    await leave('hyatt');
    await stop(3, 2, 'millennium', ['local', 'photo', 'hotdog']);
    await leave('millennium');
    await stop(4, 3, 'river', ['ticket', 'guide']);
    await leave('river');
    await stop(5, 4, 'registration', ['registration', 'coffee']);
    await leave('registration');
    await stop(6, 5, 'expo', ['aibooth', 'emrbooth']);
    await leave('expo');
    await stop(7, 6, 'session', ['speaker', 'attendee']);
    await leave('session');
    await stop(8, 7, 'skydeck', ['ticket', 'ledge']);
    await leave('skydeck');
    await stop(9, 8, 'departure', ['checkin', 'security']);
    await leave('departure');
  } else if (tripId === 'fukuoka') await fukuoka();
  else await everyone();
  await page.waitForSelector('#ending:not(.hidden)', { timeout: 10000 });
  console.log('ending:', await page.$eval('#ending-stats', (e) => e.textContent));
  await shot('11-ending');
} finally {
  await browser.close();
}

/** Any trip: in every place, talk to everyone until nothing is left, then leave. */
async function everyone() {
  await page.evaluate(() => (window.__e2eMiss = 1));
  const count = await page.evaluate(() => window.__machi.chapters());
  let talks = 0;
  for (let c = 0; c < count; c++) {
    console.log(`${c + 1} place ${c}`);
    await waitPlace(c);
    await shot(`${c + 1}-place`);
    if (tripId === 'night') {
      await tap(page.viewport().width / 2, page.viewport().height / 2);
      await page.waitForFunction(() => document.querySelector('#door-button').textContent.includes('들어가기'));
      await page.keyboard.down('w');
      await page.waitForSelector('#talk-button:not(.hidden)');
      await page.keyboard.up('w');
    }
    for (let guard = 0; guard < 12; guard++) {
      const [id] = await page.evaluate(() => window.__machi.pending());
      if (!id) break;
      await talkTo(id);
      await finishDialogue(`${c + 1}-${id}-${guard}`);
      talks++;
    }
    const left = await page.evaluate(() => window.__machi.pending());
    if (left.length) throw new Error(`place ${c}: still to talk to ${left.join(', ')}`);
    if (tripId === 'night') {
      await page.keyboard.press('r');
      await page.keyboard.down('w');
      await page.waitForSelector('#door-button:not(.hidden):enabled');
      await page.keyboard.press('e');
      await page.waitForFunction(() => window.__machi.exitScreen().y > innerHeight * .69);
      await page.keyboard.up('w');
    }
    await leave(`place-${c}`);
  }
  console.log(`talked ${talks} times`);
}

async function fukuoka() {
  console.log('1 airport');
  await waitPlace(0);
  await shot('1-airport');
  await page.evaluate(() => (window.__e2eMiss = 1));
  for (const id of ['immigration', 'customs', 'info']) {
    await talkTo(id);
    await finishDialogue(`1-${id}`);
  }
  console.log('  todo:', await page.$eval('#quest-count', (e) => e.textContent));
  await leave('airport');

  console.log('2 rental car');
  await waitPlace(1);
  await shot('2-rental');
  for (const id of ['counter', 'handover']) {
    await talkTo(id);
    await finishDialogue(`2-${id}`);
  }
  await leave('rental');

  await stop(3, 2, 'sushi', ['staff', 'chef']);
  await leave('sushi');
  await stop(4, 3, 'minpaku', ['host']);
  await leave('minpaku');
  await stop(5, 4, 'yufuin', ['parking', 'korokke', 'local']);
  await leave('yufuin');
  await stop(6, 5, 'golf', ['front', 'starter']);
  await leave('golf');
  await stop(7, 6, 'tower', ['ticket', 'photo']);
  await leave('tower');
  await stop(8, 7, 'seaside', ['staff', 'staff', 'cashier']);
  await leave('seaside');
  await stop(9, 8, 'tenjin', ['cafe', 'drugstore', 'fruit', 'lost', 'clothes']);
  console.log('  todo:', await page.$eval('#quest-count', (e) => e.textContent));
  await leave('tenjin');
  await stop(10, 9, 'izakaya', ['master']);
  await leave('izakaya');
}

if (errors.length) {
  console.error('page errors:', errors);
  process.exit(1);
}
console.log('ok, no page errors');
