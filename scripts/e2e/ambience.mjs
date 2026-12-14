// Run on the Vite dev server. Measure the audio graph without changing system volume.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const browser=await puppeteer.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
const base=process.argv[2]??'http://localhost:5173/';
try {
  const p=await browser.newPage();
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.evaluateOnNewDocument(()=>{
    window.__machiFast=true;
    localStorage.setItem('mylingomachi:v3',JSON.stringify({trips:{},last:'fukuoka',settings:{autoMic:false}}));
    window.SpeechRecognition=class {
      start(){window.rec=this}
      stop(){this.onend?.()}
      abort(){this.stop()}
    };
    window.AudioContext=class extends AudioContext {
      createGain(){
        const gain=super.createGain();
        const connect=gain.connect.bind(gain);
        gain.connect=(node,...args)=>{
          if(node===this.destination && !window.bus){
            window.bus=gain;
            window.meter=this.createAnalyser();
            connect(window.meter);
          }
          return connect(node,...args);
        };
        return gain;
      }
    };
  });
  await p.goto(base+'?trip=fukuoka&chapter=2');
  await p.waitForSelector('#door-button:not(.hidden)');
  const report=await p.evaluate(async()=>{
    const {trips}=await import('/src/trip.ts');
    const {soundscapeFor}=await import('/src/world/soundscape.ts');
    const ctx=new OfflineAudioContext(1,1,24000);
    const names=new Set();
    let chapters=0;
    for(const trip of trips.filter(t=>t.id!=='night')){
      for(const c of trip.chapters){
        const layers=soundscapeFor(c.local);
        if(!layers)throw Error('Missing ambience in '+c.local);
        for(const [name] of layers)names.add(name);
        chapters++;
      }
    }
    for(const name of names){
      const r=await fetch('./ambience/'+name+'.mp3');
      const clip=await ctx.decodeAudioData(await r.arrayBuffer());
      const x=clip.getChannelData(0);
      let sum=0;
      for(const v of x)sum+=v*v;
      if(!(clip.duration>20 && sum/x.length>1e-6))throw Error('Bad recording '+name);
    }
    return {chapters,sounds:names.size};
  });
  assert.deepEqual(report,{chapters:68,sounds:16});
  console.log(report);
  const level=async()=>p.evaluate(()=>{
    const x=new Float32Array(window.meter.fftSize);
    window.meter.getFloatTimeDomainData(x);
    return Math.sqrt(x.reduce((sum,v)=>sum+v*v,0)/x.length);
  });
  await p.keyboard.press('e');
  await p.waitForFunction(()=>document.querySelector('#door-button').textContent.includes('들어가기'));
  await p.waitForFunction(()=>window.bus?.gain.value>.4);
  await new Promise(r=>setTimeout(r,1250));
  const outside=await level();
  assert.ok(outside>.00001);
  await p.keyboard.press('e');
  await p.waitForSelector('.performance[data-playing]');
  await p.waitForFunction(()=>window.bus.gain.value<.16 && window.bus.gain.value>.14);
  const talking=await level();
  assert.ok(talking>.00001);
  await p.waitForSelector('.mic-button',{visible:true});
  await p.click('.mic-button');
  await p.waitForFunction(()=>window.rec && window.bus.gain.value<.019);
  await p.evaluate(()=>window.rec.stop());
  await p.waitForFunction(()=>window.bus.gain.value>.14);
  await p.click('#dlg-sound');
  await p.waitForFunction(()=>window.bus.context.state==='suspended');
  await p.click('#dlg-sound');
  await p.waitForFunction(()=>window.bus.context.state==='running');
  await p.click('#dlg-close');
  await p.waitForFunction(()=>window.bus.gain.value>.4);
  await p.click('#settings-button');
  await p.waitForFunction(()=>window.bus.context.state==='suspended');
  await p.click('#settings-close');
  await p.waitForFunction(()=>window.bus.context.state==='running');
  assert.deepEqual(errors,[]);
  console.log({outside,talking});
}finally{await browser.close()}
