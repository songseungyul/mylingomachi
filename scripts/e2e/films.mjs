// Exercise the real media clock. The rest of the branching tests use __machiFast.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base=process.argv[2]??'http://localhost:5173/';
const browser=await puppeteer.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']});
mkdirSync('e2e-out',{recursive:true});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.evaluateOnNewDocument(()=>{
    localStorage.setItem('mylingomachi:v3',JSON.stringify({trips:{},settings:{autoMic:false}}));
    window.SpeechRecognition=class {
      start(){
        queueMicrotask(()=>{
          this.onresult({resultIndex:0,results:[Object.assign([{transcript:window.repeat}],{isFinal:true})]});
          this.onend();
        });
      }
      stop(){this.onend?.()}
      abort(){this.stop()}
    };
    const play=HTMLMediaElement.prototype.play;
    window.films=[];
    HTMLMediaElement.prototype.play=function(){
      if(this.src.includes('/films/') && !window.films.includes(this))window.films.push(this);
      return play.call(this);
    };
  });
  const waitForFilm=async(slow=false)=>page.waitForFunction(rate=>{
    const layer=document.querySelector('.performance[data-playing="speak"]');
    return window.films.some(video=>!video.muted && video.currentTime>.08 && !video.paused &&
      video.playbackRate===rate && layer?.dataset.film===new URL(video.src).pathname.split('/').pop());
  },{timeout:35000},slow?.72:1);
  const waitForReaction=()=>page.waitForFunction(()=>{
    return document.querySelector('.say-card') &&
      document.querySelector('.performance[data-playing="listen"]')?.dataset.film==='listen.mp4' &&
      window.films.some(f=>f.muted && !f.paused && f.loop && f.currentTime>.15);
  },{timeout:20000});
  for(const [trip,dialogue,actor,repeat] of [
    ['eng1','en-u02-d1','en9','Could you say that again?'],
    ['fukuoka','trip-d10','ja5','もう一度'],
  ]){
    const mobile=actor==='ja5';
    await page.setViewport(mobile ? {width:390,height:844,isMobile:true,hasTouch:true} :
      {width:960,height:620});
    await page.goto(base+'?trip='+trip+'&dialogue='+dialogue);
    await page.waitForSelector('#hud-top:not(.hidden)',{timeout:35000});
    await page.evaluate(t=>{
      window.repeat=t;
      document.getElementById('quests').open=true;
    },repeat);
    await page.click('#quest-list .target');
    await waitForFilm();
    await page.screenshot({path:'e2e-out/film-'+actor+'.jpg',quality:92});
    await waitForReaction();
    const dimensions=await page.evaluate(async actor=>{
      const {filmSize}=await import('/src/film.ts');
      const [width,height]=filmSize(actor);
      return window.films.every(video=>video.videoWidth===width && video.videoHeight===height);
    },actor);
    assert.ok(dimensions,'Speech and listening clips must fit the portrait for '+actor);
    await page.screenshot({path:'e2e-out/listening-'+actor+'.jpg',quality:92});
    await page.click('.mic-button');
    await waitForFilm(true);
    await waitForReaction();
    const lines=await page.evaluate(()=>window.films.filter(v=>!v.muted).map(v=>v.src));
    assert.ok(lines.length>=2 && lines.every(url=>url.includes('/films/'+actor+'/')));
    assert.equal(lines.at(-1),lines.at(-2));
    await page.click('#dlg-close');
    await page.waitForFunction(()=>!document.querySelector('.performance') && window.films.every(v=>v.paused));
    console.log(actor,'playback, listening, repeat and close OK');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
