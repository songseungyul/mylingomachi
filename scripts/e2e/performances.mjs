// Run on a Vite dev server. Verify cast assignments and facial geometry for each
// performance, and speak both sides of every fork through a stand-in mic.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await page.evaluateOnNewDocument(()=>{
    window.__machiFast=true;
    window.SpeechRecognition=class {
      start(){
        const transcript=window.heard;
        queueMicrotask(()=>{
          this.onresult({resultIndex:0,results:[Object.assign([{transcript}],{isFinal:true})]});
          this.onend();
        });
      }
      abort(){}
      stop(){}
    };
  });
  await page.goto(process.argv[2]??'http://localhost:5173/');
  await page.waitForFunction(()=>window.__machi);
  const report=await page.evaluate(async()=>{
    const {trips}=await import('/src/trip.ts');
    const {castId}=await import('/src/world/world.ts');
    const {loadCourse}=await import('/src/content.ts');
    const {setLang}=await import('/src/lang.ts');
    const {DialogueWindow}=await import('/src/dialogue.ts');
    const {progress}=await import('/src/progress.ts');
    const {spokenReply}=await import('/src/match.ts');
    const panel=document.getElementById('dlg-panel');
    const courses={ja:await loadCourse('ja'),en:await loadCourse('en')};
    const dialogue=new DialogueWindow(courses.ja);
    progress.settings.autoMic=false;
    let visits=0, actors=0, forks=0, outcomes=0, runs=0;
    const seen=new Set();
    for (const trip of trips.filter(t=>t.id!=='night')) {
      for (const c of trip.chapters) for(const n of c.npcs){
        if(!new RegExp('^'+trip.lang+'[0-9]+$').test(castId(n)) || +castId(n).slice(2)>=(trip.lang==='en'?16:48)) throw Error('Missing actor '+n.name);
        actors++;
        visits+=n.dialogues.length;
        for(const id of n.dialogues) {
          if(!courses[trip.lang].branches.routes[id]) throw Error('No fork in '+id);
          seen.add(id);
        }
      }
    }
    // Run each alternate path in isolation. No virtual delays or manual
    // navigation here. Separate in-world tests exercise real timing.
    const original=window.setTimeout;
    window.setTimeout=(cb,ms,...args)=>{
      if(ms<=30){queueMicrotask(()=>cb(...args)); return 0;}
      return original(cb,ms,...args);
    };
    const step=async(condition,where)=>{
      for(let i=0;i<150;i++) {
        if(condition())return;
        await Promise.resolve();
      }
      throw Error('Stopped at '+where+' '+panel.textContent.slice(-160));
    };
    const run=async(course,id,choices={},bill='')=>{
      const lines=course.dialogueById.get(id).dialogue.lines;
      const planned=[],responses=[];
      let i=0,needsClosing=false;
      while(i<lines.length){
        const line=course.lineItem(course.dialogueById.get(id).dialogue,i);
        if (lines[i].speaker==='other'){
          responses.push(bill && i===1 ? bill : line.text); i++; continue;
        }
        const b=course.branches.routes[id]?.[i];
        if (!b || choices[i]===undefined){needsClosing=i===lines.length-1; planned.push(line); i++; continue;}
        const alt=course.phrase(b.answer,'alt');
        if (spokenReply(line,alt,[alt.text])!==alt) throw Error('Ambiguous reply '+id+' '+i);
        planned.push(alt);
        responses.push(course.phrase(b.response,'other').text);
        if (b.follow){
          const f=b.follow[choices[i]];
          planned.push(course.phrase(f.answer,'follow'));
          responses.push(course.phrase(f.response,'outcome').text);
        }
        i=b.resume??lines.length;
      }
      if (needsClosing) {
        const ending = id==='trip-d10' && choices[6]!==undefined ? 'trip-d10.tuna' : id;
        responses.push(course.phrase(course.branches.closings[ending],'closing').text);
      }
      const done=dialogue.open(id,{name:'Test'});
      for (const item of planned) {
        await step(()=>panel.querySelector('.mic-button:not([disabled])'),id);
        window.heard=item.text;
        panel.querySelector('.mic-button').click();
        await step(()=> !panel.querySelector('.mic-button') || panel.querySelector('.mic-status.bad'),id);
        if (panel.querySelector('.mic-status.bad')) throw Error('Rejected '+item.text);
      }
      await step(()=>panel.querySelector('.summary'),id);
      const actual=[...document.querySelectorAll('#dlg-log .other .bubble')].map(e=>e.querySelector('.ja,.en-text').textContent);
      if (JSON.stringify(actual)!==JSON.stringify(responses)) throw Error(id+' '+JSON.stringify({actual,responses}));
      panel.querySelector('.summary .primary').click();
      if ((await done).accuracy!==100) throw Error('Score '+id);
      runs++;
    };
    for (const [lang,id,i,input] of [
      ['ja','trip-d10',2,'2人'], ['ja','trip-d10',4,'テーブルでお願いします'],
      ['ja','trip-d15',1,'海鮮丼を2つ'], ['ja','ja-u04-d2',1,'紅茶'],
      ['en','chi-d17',5,'window please'], ['en','en-u39-d1',5,'3 at 8']
    ]) {
      setLang(lang);
      const course=courses[lang];
      const a=course.lineItem(course.dialogueById.get(id).dialogue,i);
      const b=course.phrase(course.branches.routes[id][i].answer,'alt');
      if(spokenReply(a,b,[input])!==b)throw Error('Short answer '+input);
    }
    for(const [lang,course] of Object.entries(courses)){
      setLang(lang);dialogue.setCourse(course);
      for (const [id,branches] of Object.entries(course.branches.routes)){
        if (!seen.has(id)) throw Error('Unused '+id);
        dialogue.enterPlace();
        await run(course,id);
        for (const [i,b] of Object.entries(branches)){
          await run(course,id,{[i]:0});
          forks++;
          if (b.follow){await run(course,id,{[i]:1});outcomes++;}
        }
      }
      if(lang==='ja'){
        for(const [order,bill] of [[{1:0},'bowls'],[{3:0},'coffee'],[{1:0,3:0},'both']]){
          await run(course,'trip-d15',order);
          await run(course,'trip-d16',{},course.phrase(course.branches.bills[bill],'bill').text);
        }
      }
    }
    window.setTimeout=original;
    return {visits,actors,dialogs:seen.size,forks,outcomes,runs};
  });
  console.log(report);
  assert.equal(report.visits,180);
  assert.equal(report.actors,159);
  const count=await page.evaluate(async()=>{
    const {faceRig}=await import('/src/world/faceRig.ts');
    const {Articulation}=await import('/src/articulation.ts');
    let count=0;
    for (const [lang,n] of [['en',16],['ja',48]]) {
      for(let i=0;i<n;i++){
        const face=await faceRig(lang+i);
        const pos=face.root.children[0].geometry.attributes.position;
        const width=()=>pos.getX(308)-pos.getX(78);
        const open=()=>pos.getY(13)-pos.getY(14);
        face.pose([0,0,0],1,0,0,0,0);
        if(Math.abs(open())>.01)throw Error('Lip seal '+lang+i);
        face.pose([.91,-.2,0],1,1,0,0,0);
        const wide=width();
        if(open()<.13||Math.abs(pos.getY(159)-pos.getY(145))>.002)throw Error('Open jaw or eyelids '+lang+i);
        face.pose([.3,0,0],1,1,.09,-.04,.02,.033,.015,.8);
        for(const [top,bottom] of [[159,145],[386,374]]){
          if(Math.abs(pos.getY(top)-pos.getY(bottom))>.002)throw Error('Blink in motion '+lang+i);
        }
        face.pose([.26,.88,0],1,0,0,0,0);
        if(width()>.89*wide||pos.array.some(x=>!Number.isFinite(x)))throw Error('Round lips '+lang+i);
        face.dispose();
        count++;
      }
    }
    for(const [text,ja,i] of [['あま',true,1],['I promise.',false,2]]){
      const track=new Articulation(text,ja,1);
      track.begin(0);
      if (track.sample(10)[0]<.6)throw Error('Open vowel '+text);
      track.align(i,319);
      if(track.sample(324)[0]!==0)throw Error('Late boundary '+text);
      track.end();
      if(track.sample(400)[0]!==0)throw Error('Speech stop '+text);
    }
    return count;
  });
  assert.equal(count,64);
  console.log('animated faces',count);
  const audio=await page.evaluate(async()=>{
    const {trips}=await import('/src/trip.ts');
    const {castId}=await import('/src/world/world.ts');
    const {loadCourse}=await import('/src/content.ts');
    const {recordingKey,speak,stopSpeaking}=await import('/src/speech.ts');
    const {filmFor,listeningFilmFor,filmSize,filmPortraitFor}=await import('/src/film.ts');
    const clips=new Map();
    if(filmPortraitFor('ja5','trip-d10')!=='sushi-staff' || filmPortraitFor('ja5','trip-d11')){
      throw Error('Sushi portrait must be scoped to the staff role');
    }
    const {setLang}=await import('/src/lang.ts');
    const ctx=new OfflineAudioContext(1,1,24000);
    const totals={};
    for(const lang of ['ja','en']){
      const course=await loadCourse(lang);
      const bank=await fetch('./voice/'+lang+'.json').then(r=>r.json());
      const expected=new Set();
      for(const trip of trips.filter(t=>t.lang===lang&&t.id!=='night')){
        for(const chapter of trip.chapters) for(const npc of chapter.npcs){
          const actor=castId(npc);
          const isPilot=(trip.id==='eng1' && npc.dialogues.includes('en-u02-d1')) ||
            (trip.id==='fukuoka' && npc.dialogues.includes('trip-d10'));
          if(isPilot && !listeningFilmFor(actor,npc.dialogues[0]))throw Error('Missing reaction '+actor);
          const key=t=>{
            const k=recordingKey(t,actor,npc.pitch);
            if(isPilot){
              const url=filmFor(actor,k);
              if(!url)throw Error('No film for '+actor+' '+t);
              clips.set(url,{k,actor});
            }
            return k;
          };
          const add=p=>{if(p)expected.add(key(course.phrase(p,'test').tts))};
          for(const id of npc.dialogues){
            const d=course.dialogueById.get(id).dialogue;
            d.lines.forEach((l,i)=>{if(l.speaker==='other')expected.add(key(course.lineItem(d,i).tts))});
            for(const b of Object.values(course.branches.routes[id])){
              add(b.response); b.follow?.forEach(f=>add(f.response));
            }
            add(course.branches.closings?.[id]);
            add(course.branches.closings?.[id+'.tuna']);
            if(id==='trip-d16')Object.values(course.branches.bills).forEach(add);
          }
        }
      }
      const queue=[...expected];
      async function decode(){
        while(queue.length){
          const key=queue.pop();
          if(!bank[key])throw Error('Missing cues '+key);
          const [env,marks]=bank[key];
          const bytes=await fetch('./voice/'+key+'.mp3').then(r=>r.arrayBuffer());
          const buffer=await ctx.decodeAudioData(bytes);
          if(buffer.duration<.12||Math.abs(buffer.duration-env.length*.025)>.17||
            !/[1-9]/.test(env)||!marks.length||marks.some(([t],i)=>t<0||(i&&t<marks[i-1][0])))throw Error('Audio '+key);
        }
      }
      await Promise.all(Array.from({length:5},decode));
      totals[lang]=expected.size;
    }
    if(clips.size!==21)throw Error('Expected 21 pilot films, got '+clips.size);
    for(const [url,{k,actor}] of clips){
      const video=document.createElement('video');
      video.muted=video.playsInline=true;
      const ready=new Promise((resolve,reject)=>{
        video.onloadeddata=resolve;
        video.onerror=()=>reject(Error('Cannot decode '+url));
      });
      video.src=url;
      await ready;
      const original=await ctx.decodeAudioData(await (await fetch('./voice/'+k+'.mp3')).arrayBuffer());
      const [width,height]=filmSize(actor);
      if(Math.abs(original.duration-video.duration)>.065 || video.videoWidth!==width || video.videoHeight!==height)
        throw Error('Video format or duration '+url);
      video.removeAttribute('src');
      video.load();
    }
    window.__machiFast=false;
    for(const [lang,actor,text,slow] of [['en','en4','Hello. Are you a tourist?',false],
      ['ja','ja5','なんめいさまですか',true],['en','en9','Hi! What can I get you?',false]]){
      setLang(lang);
      let track;
      const samples=[];
      const timer=setInterval(()=>{if(track)samples.push(track.sample()[0])},20);
      await speak(text,{actor,slow,pitch:1.25,onStart:t=>track=t});
      clearInterval(timer);
      const url=filmFor(actor,recordingKey(text,actor,1.25));
      if(url && (!(track?.audio instanceof HTMLVideoElement) || !track.audio.src.endsWith(url.slice(1)) ||
         track.audio.playbackRate!==(slow?.72:1) || !track.audio.ended))throw Error('Film playback '+actor);
      if(!url && !track?.audio?.src.includes('/voice/'))throw Error('Recording '+actor);
      if(Math.max(...samples)<.4 || track.sample()[0]!==0) throw Error('Playback '+lang);
      const replay=speak(text,{actor,pitch:1.25});
      stopSpeaking();
      await replay;
    }
    return totals;
  });
  console.log('verified actor recordings',audio);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
