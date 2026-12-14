// Run against a Vite dev server. Sample the same guest rig with and without motion.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const browser = await puppeteer.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
try {
  const page = await browser.newPage();
  await page.goto(process.argv[2] || 'http://localhost:5173/');
  for (const reduced of [false,true]) {
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]);
    const sample = await page.evaluate(async()=>{
      const {Builder} = await import('/src/world/place.ts');
      const {addGuests} = await import('/src/world/places/guests.ts');
      const b = new Builder();
      const update = addGuests(b);
      const find = name => b.root.getObjectByName(name);
      return [1.2,2.65,3.55,5.2,8,7.55,2.55].map(t=>{
        update(t);
        const mesh = find('noodles');
        const y = mesh.geometry.attributes.position;
        return {
          height:mesh.visible ? y.getY(0)-y.getY(24) : 0,
          grip:find('chopsticks').rotation.z,
          left:find('guest-left').children[0].rotation.x,
          right:find('guest-right').children[0].rotation.x,
        };
      });
    });
    if (reduced) {
      for (const pose of sample) assert.deepEqual(pose,sample[0]);
    } else {
      const [dip,lift,sip,rest,next,left,right] = sample;
      assert.deepEqual(dip.height,0);
      assert.ok(lift.height>.035 && sip.height<lift.height && rest.height===0);
      assert.ok(lift.grip>dip.grip && Math.abs(next.grip-dip.grip)<1e-7);
      assert.ok(left.left>left.right && right.right>right.left);
    }
  }
  console.log('Guest motion and reduced motion passed');
} finally {
  await browser.close();
}
