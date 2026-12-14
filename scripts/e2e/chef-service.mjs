// Run against the local Vite server. Verify the actual scene graph, including
// cancellation and a second order, independently from the accessible dish list.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage();
  await page.goto(process.argv[2] || 'http://localhost:5173');
  for (const reduce of [false,true]) {
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduce?'reduce':'no-preference'}]);
    const result = await page.evaluate(async()=>{
      const {buildNight} = await import('/src/world/places/night.ts');
      const place = buildNight();
      const {portrait,root} = place;
      const {service} = portrait;
      const tray = root.getObjectByName('meal-tray');
      const hands = root.getObjectByName('serving-hands');
      const original = performance.now;
      let now = 0, served = 0;
      performance.now = ()=>now;
      const sample = ms=>{
        now = ms;
        place.update(ms/1000,.05);
        const count = tray.children.filter(m=>m.visible && m.material.map?.image?.src?.endsWith('dishes.png')).length;
        return [tray.visible,hands.visible,served,tray.position.y,count];
      };
      try {
        portrait.play('listen');
        await new Promise(resolve=>setTimeout(resolve,800));
        service.serve([2,0,1,1,0],()=>served++);
        const reach = sample(3400);
        const land = sample(4450);
        const done = sample(5400);
        service.eat(0);
        const eaten = sample(5500);
        service.clear();
        service.serve([0,1,0,0,0],()=>served++);
        service.clear();
        const cancelled = sample(12000);
        return {reach,land,done,eaten,cancelled};
      } finally {
        performance.now = original;
        portrait.dispose();
      }
    });
    const {reach,land,done,eaten,cancelled} = result;
    if(reduce) assert.deepEqual(reach,done);
    else {
      assert.deepEqual(reach.slice(0,3),[true,true,0]);
      assert.ok(reach[3]>land[3] && Math.abs(land[3]-.806)<.001);
      assert.equal(land[1],true);
    }
    assert.deepEqual(done.slice(0,3),[true,false,1]);
    assert.equal(done[4],4);
    assert.equal(eaten[4],3);
    assert.deepEqual(cancelled.slice(0,3),[false,false,1]);
  }
  console.log('Tray placement, portions, cancellation and reduced motion passed');
} finally { await browser.close(); }
