import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
mkdirSync('e2e-out', {recursive:true});
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const mobile = process.argv.includes('--mobile');
  await page.setViewport(mobile ? {width:390,height:844,isMobile:true,hasTouch:true} : {width:1280,height:800});
  await page.evaluateOnNewDocument(() => {
    window.__machiFast = !location.search.includes("sound=1");
    window.SpeechRecognition = class {
      start() {
        const transcript = window.answer;
        setTimeout(() => {
          this.onresult({resultIndex:0, results:[{isFinal:true,length:1,0:{transcript}}]});
          this.onend();
        },100);
      }
      abort() {}
    };
  });
  const url = new URL(process.argv[2] || 'http://localhost:5173');
  url.search = '?trip=night&chapter=0';
  if (process.argv.includes('--sound')) url.searchParams.set('sound','1');
  await page.goto(url.href);
  const shot = name => page.screenshot({path:'e2e-out/yatai-'+(mobile?'mobile-':'')+name+'.png'});
  const click = key => page.click('[data-do="'+key+'"]');
  const wait = async phase => {
    await page.waitForSelector('[data-phase="'+phase+'"] .yt-mic:not(:disabled)');
    console.log(phase);
  };
  await page.waitForSelector('#hud-top:not(.hidden)');
  await page.evaluate(() => {
    const box = document.querySelector('#set-mic');
    if (box.checked) box.click();
  });
  await shot('street');
  if (mobile) {
    await page.tap('#game canvas');
    await page.waitForFunction(() => document.querySelector('#door-button').textContent.includes('들어가기'));
    await page.tap('#door-button');
  } else {
    await page.keyboard.down('w');
    await page.waitForSelector('#door-button:not(.hidden)');
    // Holding W against the closed panel must never start the conversation.
    await page.evaluate(() => new Promise(resolve => {
      let frames = 0;
      const tick = () => ++frames === 45 ? resolve() : requestAnimationFrame(tick);
      tick();
    }));
    await page.keyboard.up('w');
    assert.equal(await page.$('.yatai'), null);
    await page.keyboard.press('e');
    await page.waitForFunction(() => document.querySelector('#door-button').textContent.includes('들어가기'));
    await shot('door');
    await page.keyboard.down('w');
  }
  await wait('seat');
  await page.keyboard.up('w');
  await click('ko');
  await shot('seat');
  async function say(text) {
    await page.evaluate(t => window.answer=t,text);
    await click('mic');
  }
  await say('二人です');
  await wait('order');
  await say('こんにちは');
  await page.waitForFunction(()=>document.querySelector('.yt-status')?.textContent.includes('다시 말해 주세요'));
  await wait('order');
  await say('餃子はいくらですか');
  await page.waitForFunction(()=>document.querySelector('.yt-sub')?.textContent.includes('400円'));
  await wait('order');
  await click('menu');
  await click('+0');
  await click('+3');
  await shot('menu');
  await click('menu');
  await click('act:order');
  await wait('check');
  await click('act:edit');
  await click('menu');
  await say('豚骨ラーメンを二つと、餃子と生ビールをお願いします');
  await wait('check');
  assert.match(await page.$eval('.yt-bill',e=>e.textContent),/2,500円/);
  await say('はい');
  await page.waitForSelector('[data-phase="preparing"]');
  assert.equal(await page.$('.yt-eat'), null);
  await wait('meal');
  await new Promise(r=>setTimeout(r,800));
  assert.equal((await page.$$('.yt-tray i')).length,4);
  await shot('meal');
  await say('おいしいです');
  await page.waitForFunction(()=>document.querySelector('.yt-sub')?.textContent.includes('スープ'));
  await wait('meal');
  await click('eat');
  assert.equal((await page.$$('.yt-tray i')).length,3);
  await say('お会計お願いします');
  await wait('pay');
  await new Promise(r=>setTimeout(r,600));
  await shot('pay');
  await say('カードでお願いします');
  await page.waitForSelector('.yt-review');
  await page.waitForFunction(() => document.querySelector('.yt-sub')?.textContent.includes('ありがとうございました'));
  await page.keyboard.press('Escape');
  await page.waitForSelector('#hud-top:not(.hidden)');
  assert.match(await page.$eval('#quest-count',e=>e.textContent),/1\/1/);
  await page.keyboard.press('r');
  await page.keyboard.down('w');
  await page.waitForSelector('#door-button:not(.hidden):enabled');
  await page.keyboard.up('w');
  await clickDoor();
  await page.waitForFunction(() => document.querySelector('#door-button').textContent.includes('나오기'));
  await clickDoor();
  await page.waitForSelector('#door-button.hidden');
  await page.click('#quests summary');
  await page.waitForSelector('#quests[open] .exit-item', { visible: true, timeout: 3000 });
  await page.click('#quest-list .exit-item');
  await page.waitForSelector('#ending:not(.hidden)',{timeout:16000}).catch(async e=>{
    await shot('exit-failed');
    console.log(await page.evaluate(()=>({screen:window.__machi.exitScreen(),hud:document.querySelector('.action-bar').innerText, visible:document.querySelector('#hud-top').innerText})));
    throw e;
  });
  assert.deepEqual(errors,[]);
  async function clickDoor() { await page.click('#door-button'); }
  console.log('ok');
} finally { await browser.close(); }
