// Run against Vite. Compare the same pose with and without facial projection.
// Loading the side atlas alone doesn't prove it reaches the visible face.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const url=process.argv[2] ?? 'http://127.0.0.1:5173/';
const browser=await puppeteer.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  // Isolate the test scene from the game's entry screen and animation loop.
  await page.setRequestInterception(true);
  page.on('request',req=>req.resourceType()==='document' ? req.respond({
    status:200,contentType:'text/html',body:'<head><link rel="icon" href="data:,"></head><body></body>',
  }) : req.continue());
  await page.goto(url);
  const results=await page.evaluate(async()=>{
    const T=await import('/node_modules/.vite/deps/three.js');
    const {photoCast}=await import('/src/world/japan.ts');
    const cast=photoCast(),scene=new T.Scene(),group=new T.Group();
    const renderer=new T.WebGLRenderer({antialias:true});
    const camera=new T.PerspectiveCamera(26,1,.01,10);
    renderer.setSize(480,480);
    scene.add(group,new T.HemisphereLight(0xfff7ed,0xb8aea2,1.75));
    scene.background=new T.Color(0x948b81);
    const key=new T.DirectionalLight(0xffedd2,1.5);
    key.position.set(3,6,5);
    scene.add(key);
    const gl=renderer.getContext();
    function draw() {
      renderer.render(scene,camera);
      const pixels=new Uint8Array(480*480*4);
      gl.readPixels(0,0,480,480,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      return pixels;
    }
    const samples=[];
    for(const id of [8,5,12]) { // standard, sushi, glasses
      const actor=cast(id);
      group.add(actor.root);
      await actor.ready;
      actor.update(0,0,0,2,false);
      let projection,shift;
      actor.root.traverse(obj=>{
        if(obj.geometry?.attributes.profileFace) {
          projection=obj.geometry.attributes.profileFace;
          shift=obj.geometry.attributes.profileShift;
        }
      });
      if(!projection) throw Error('Missing profile for actor '+id);
      if(shift?.count!==projection.count || !shift.array.some(v=>v!==0))
        throw Error('Missing registration for actor '+id);
      const saved=projection.array.slice(),counts=[];
      for(const angle of [0,45,65,90,-45,-65,-90,70,75,80,-70,-75,-80]) {
        const rad=angle*Math.PI/180;
        camera.position.set(-.85*Math.sin(rad),1.6,.85*Math.cos(rad));
        camera.lookAt(.045,1.55,0);
        projection.array.set(saved);
        projection.needsUpdate=true;
        const full=draw();
        for(let i=3;i<projection.array.length;i+=4)projection.array[i]=0;
        projection.needsUpdate=true;
        const control=draw();
        let changed=0;
        for(let i=0;i<full.length;i+=4) {
          const diff=Math.abs(full[i]-control[i])+Math.abs(full[i+1]-control[i+1])+Math.abs(full[i+2]-control[i+2]);
          if(diff>12) changed++;
        }
        counts.push(changed);
      }
      samples.push({id,counts});
      group.remove(actor.root);
    }
    // Dialogue IDs for each distinct frame style. Both pieces should follow
    // the animated skull independently of the shader's photo handoff.
    for(const id of [0,7,12,22,38,47,53,56]) {
      const actor=cast(id);
      group.add(actor.root);
      await actor.ready;
      const parts=['spectacles','lenses'].map(name=>actor.root.getObjectByName(name));
      let face;
      actor.root.traverse(obj=>{if(obj.geometry?.attributes.profileFace) face=obj;});
      for(const part of parts) {
        if(!face || !part || part.parent!==face.parent) throw Error('Missing eyewear for '+id);
        const {position,normal}=part.geometry.attributes;
        if(!position.count || !position.array.every(Number.isFinite) || !normal.array.every(Number.isFinite))
          throw Error('Invalid eyewear geometry for '+id);
      }
      for(const angle of [65,72,80,-65,-72,-80]) {
        actor.root.rotation.y=angle*Math.PI/180;
        actor.update(.03,0,.25,2,false);
        actor.root.updateMatrixWorld(true);
        for(const part of parts) {
          if(!part.visible || !face.matrixWorld.equals(part.matrixWorld))
            throw Error('Detached eyewear for '+id+' at '+angle);
        }
      }
      group.remove(actor.root);
    }
    return samples;
  });
  assert.deepEqual(errors,[]);
  for(const {id,counts} of results) {
    assert.equal(counts[0],0,'Front texture changed for actor '+id);
    assert.ok(counts.slice(1).every(x=>x>200),'Missing side texture for actor '+id);
    assert.ok(counts[3]>counts[1] && counts[6]>counts[4],'Insufficient profile coverage for actor '+id);
  }
  console.log(results);
} finally {
  await browser.close();
}
