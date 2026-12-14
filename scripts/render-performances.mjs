// Offline only. Render neutral Japanese portrait textures from the original rig.
// Requires installed Chrome and the dev dependencies. No network service.
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';

const server = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 5188, hmr: false, watch: null }, logLevel:'error' });
await server.listen();
const browser = await puppeteer.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
const output='public/cast';
mkdirSync(output,{recursive:true});

try {
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  page.on('console',m=>{ if(m.type()==='error') console.error(m.text()); });
  // Keep assets relative to the public root, and don't start the game.
  await page.setRequestInterception(true);
  page.on('request',r=>r.isNavigationRequest() ? r.respond({contentType:'text/html',body:'<!doctype html><title>Portrait camera</title><link rel="icon" href="data:,">'}) : r.continue());
  await page.goto(server.resolvedUrls.local[0]);
  const count=await page.evaluate(async()=>{
    const THREE = await import('/node_modules/three/build/three.module.js');
    const {photoCast, figures} = await import('/src/world/japan.ts');
    let seed=1234;
    Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(840,1120);
    const scene = new THREE.Scene(), stage = new THREE.Group();
    const key = new THREE.DirectionalLight(0xfff3e5,1.45);
    key.position.set(-.85,1.25,1.4);
    const rim = new THREE.DirectionalLight(0xffe1cb,1.53);
    rim.position.set(.7,.9,-.7);
    scene.add(stage,key,rim,new THREE.HemisphereLight(0xfff8ef,0xc4adb3,1.8));
    const camera = new THREE.OrthographicCamera(-.302,.302,.403,-.403,.01,6);
    const make=photoCast();
    let actor,eyes,head,spine;
    window.cast = async index=>{
      stage.clear();
      seed=index+1;
      actor=make(figures.indexOf(index));
      stage.add(actor.root);
      await actor.ready;
      actor.update(0,0);
      eyes=actor.root.userData.eyeHeight;
      head=actor.root.getObjectByName('face');
      spine=actor.root.getObjectByName('spine');
      if (!head || !spine || !eyes) throw Error('Missing rig '+index);
      camera.position.set(0,eyes-.205,2);
      camera.lookAt(0,eyes-.205,0);
      renderer.render(scene,camera);
      return renderer.domElement.toDataURL('image/webp',.975).split(',')[1];
    };
    return Math.max(...figures)+1;
  });
  const ids = process.argv.slice(2).map(Number);
  for (const id of ids.length ? ids : Array.from({length:count},(_,i)=>i)) {
    const data = await page.evaluate(i=>window.cast(i),id);
    writeFileSync(output+'/ja'+id+'.webp',Buffer.from(data,'base64'));
  }
} finally {
  await browser.close();
  await server.close();
}
