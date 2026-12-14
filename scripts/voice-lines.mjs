// Collect only the lines spoken by the actors. Keep both voice ranges when a
// conversation has two different speakers in different chapters.
import puppeteer from 'puppeteer-core';
import {writeFileSync} from 'node:fs';
const browser=await puppeteer.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();
  await page.goto(process.argv[2]??'http://localhost:5173/');
  const data=await page.evaluate(async()=>{
    const {trips}=await import('/src/trip.ts');
    const {loadCourse}=await import('/src/content.ts');
    const {castId}=await import('/src/world/world.ts');
    const lines={};
    for(const lang of ['ja','en']){
      const course=await loadCourse(lang);
      for(const trip of trips.filter(t=>t.lang===lang&&t.id!=='night')){
        for(const c of trip.chapters)for(const n of c.npcs){
          const id=castId(n);
          const group=lang==='en'?Number(id.slice(2))%2:Number((n.pitch??1)>1.1);
          function add(text){
            let code=2166136261;
            for(let i=0;i<text.length;i++)code=Math.imul(code^text.charCodeAt(i),16777619);
            const key=lang+group+'-'+(code>>>0).toString(16);
            if(lines[key] && lines[key]!==text)throw Error('collision');
            lines[key]=text;
          }
          const phrase=raw=>{if(raw)add(course.phrase(raw,'audio').tts)};
          for(const d of n.dialogues){
            const dialogue=course.dialogueById.get(d).dialogue;
            dialogue.lines.forEach((line,i)=>{if(line.speaker==='other')add(course.lineItem(dialogue,i).tts)});
            const b=course.branches;
            for(const branch of Object.values(b.routes[d]??{})){
              phrase(branch.response);
              branch.follow?.forEach(f=>phrase(f.response));
            }
            phrase(b.closings?.[d]);phrase(b.closings?.[d+'.tuna']);
            if(d==='trip-d16')Object.values(b.bills).forEach(phrase);
          }
        }
      }
    }
    return lines;
  });
  writeFileSync('e2e-out/lines.json',JSON.stringify(data,null,2));
  console.log(Object.keys(data).length);
}finally{await browser.close()}
