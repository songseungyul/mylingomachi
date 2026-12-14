// Run after npm run dev. Verify decoded video frames, including an interrupted line.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 680 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.evaluateOnNewDocument(() => {
    window.clips = [];
    const play = HTMLVideoElement.prototype.play;
    HTMLVideoElement.prototype.play = function () {
      const name = this.src.split('/').pop().split('.')[0];
      this.requestVideoFrameCallback(() => {
        if (!this.paused) window.clips.push(name);
      });
      return play.call(this);
    };
    // Keep the first line active until we intentionally close the panel.
    speechSynthesis.speak = u => u.onstart?.();
  });
  const url = new URL(process.argv[2] || 'http://localhost:5173/');
  url.search = '?trip=night&chapter=0&practice=1';
  await page.goto(url.href);
  const waitClip = name => page.waitForFunction(n => window.clips.at(-1) === n, {}, name);
  await page.waitForSelector('#hud-top:not(.hidden)');
  await waitClip('idle');
  await page.keyboard.down('w');
  await page.waitForSelector('#door-button:not(.hidden)');
  await page.keyboard.press('e');
  await waitClip('welcome');
  await page.waitForSelector('#talk-button:not(.hidden)');
  await page.keyboard.up('w');
  await waitClip('listen');
  await page.keyboard.press('e');
  await waitClip('speak');
  await page.keyboard.press('Escape');
  await waitClip('listen');
  await page.evaluate(() => {
    speechSynthesis.speak = u => {
      u.onstart?.();
      setTimeout(() => u.onend?.(), 450);
    };
  });
  await page.keyboard.press('e');
  for (let i = 0; i < 2; ++i) {
    await page.waitForSelector('.say-card');
    await page.click('.dlg-panel > .link-button');
    await page.waitForSelector('.feedback .primary');
    await page.click('.feedback .primary');
  }
  await waitClip('bow');
  await waitClip('listen');
  await page.click('.summary .primary');
  await page.keyboard.down('s');
  await page.keyboard.up('s');
  await page.keyboard.press('r');
  await page.keyboard.down('w');
  await page.waitForSelector('#door-button:not(.hidden):enabled');
  await page.keyboard.press('e');
  await waitClip('idle');
  await page.keyboard.up('w');
  console.log(await page.evaluate(() => window.clips));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
