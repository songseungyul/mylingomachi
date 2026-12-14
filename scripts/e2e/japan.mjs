// Run against the Vite dev server. Check every route and the first-person UI.
import puppeteer from 'puppeteer-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const url = process.argv[2] ?? 'http://127.0.0.1:5173/';
mkdirSync('e2e-out',{recursive:true});
const browser = await puppeteer.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e=>errors.push(String(e)));
page.on('console', m=>{ if(m.type()==='error') errors.push(m.text()); });
await page.evaluateOnNewDocument(()=>window.__machiFast=true);
const sleep = ms=>new Promise(r=>setTimeout(r,ms));
const shot = name=>page.screenshot({path:'e2e-out/jp-'+name+'.jpg',quality:85});
async function complete() {
  for (let i=0; i<32; i++) {
    const action = await page.waitForFunction(()=> {
      const panel=document.querySelector('.dlg-panel');
      if(panel?.querySelector('.summary')) return 'summary';
      if(panel?.querySelector('.feedback')) return 'feedback';
      if(panel?.querySelector('.say-card')) return 'skip';
      if(panel?.querySelector('.options')) return 'choose';
    }).then(h=>h.jsonValue());
    if (action==='summary') return;
    if (action==='skip') await page.click('.dlg-panel .link-button.muted');
    else if (action==='feedback') await page.click('.feedback .primary');
    else {
      await page.click('.option');
      await page.click('.dlg-panel > .primary');
    }
  }
  throw Error('No summary');
}
try {
  await page.setViewport({width:1080,height:700});
  await page.goto(url+'?trip=fukuoka&chapter=2');
  await page.waitForSelector('#door-button:not(.hidden)');
  await shot('door');
  await page.keyboard.press('e');
  await page.waitForFunction(()=>document.querySelector('#door-button').textContent.includes('들어가기'));
  assert.equal(await page.$('.jp-stage'), null);
  await shot('sushi');
  await page.keyboard.press('e');
  await page.waitForSelector('.jp-stage');
  await page.waitForSelector('.performance[data-playing]');
  await page.waitForSelector('.say-card');
  await shot('greeting');
  const original = await page.$eval('.say-card', e => e.dataset.expect);
  await page.click('.other-reply');
  assert.notEqual(await page.$eval('.say-card', e => e.dataset.expect), original);
  await page.click('.dlg-row .link-button');
  await page.click('.option:first-child');
  await page.click('.dlg-panel > .primary');
  await page.waitForSelector('.feedback.good');
  await page.click('.feedback .primary');
  await page.waitForSelector('.bubble-row.me');
  assert.match(await page.$eval('.bubble-row.me', e => e.textContent), /二人です/);
  await page.click('#dlg-history');
  await page.waitForSelector('.dialogue.history .bubble');
  await page.click('#dlg-history');
  await page.click('#dlg-ko');
  await page.waitForSelector('.dialogue.no-translation');
  await page.click('#dlg-ko');
  await complete();
  await sleep(650);
  await page.waitForSelector('.summary .scene-result');
  await shot('order');
  await page.click('.jp-prop');
  await page.waitForSelector('.jp-prop.inspect');
  await page.click('.jp-prop.inspect');
  await page.click('.summary .primary');
  await page.waitForSelector('#dialogue.hidden');
  await page.waitForSelector('#quest-list li.done');
  await page.keyboard.press('r');
  await sleep(400);
  await shot('reverse');
  const result = await page.evaluate(async()=>{
    const { trips } = await import('/src/trip.ts');
    const { prepareWalk } = await import('/src/world/japan.ts');
    const { NavGrid } = await import('/src/world/nav.ts');
    let chapters=0, people=0, calls=0, lines=0, doors=0;
    const unreachable=[];
    for (const trip of trips.filter(t=>t.id!=='night')) {
      for (const c of trip.chapters) {
        const p=c.build();
        prepareWalk(p,c);
        if (!p.firstPerson) throw Error(c.local);
        if (p.shopDoor) doors++;
        chapters++;
        const grid = new NavGrid(p.bounds,p.colliders,c.npcs.map(n=>({...p.spots[n.id],r:.42})),.34);
        for(const n of c.npcs) {
          const spot=p.spots[n.id];
          if(!grid.path(p.start.x,p.start.z,spot.x,spot.z,1.7)) unreachable.push([trip.id,c.local,n.id]);
          if(n.phone) calls++;
          else {
            if (trip.lang==='ja' && !(Number.isInteger(n.portrait) && n.portrait>=0 && n.portrait<66)) throw Error(n.name);
            people++;
          }
          lines+=n.dialogues.length;
        }
        if(!grid.path(p.start.x,p.start.z,p.exit.x,p.exit.z)) unreachable.push([trip.id,c.local,'exit']);
      }
    }
    return {chapters,people,calls,lines,doors,unreachable};
  });
  console.log(result);
  assert.deepEqual([result.chapters,result.people+result.calls,result.lines,result.doors],[68,159,180,43]);
  assert.deepEqual(result.unreachable,[]);
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await page.goto(url+'?trip=life1&chapter=1');
  await page.waitForSelector('#door-button:not(.hidden)');
  await page.tap('#game canvas');
  await page.waitForFunction(()=>document.querySelector('#door-button').textContent.includes('들어가기'));
  await shot('cafe');
  await page.tap('#quests summary');
  await page.tap('#quest-list li');
  await page.waitForSelector('.jp-stage');
  await page.waitForSelector('.performance[data-playing]');
  await page.waitForSelector('.say-card');
  await complete();
  await sleep(600);
  await shot('coffee');
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
