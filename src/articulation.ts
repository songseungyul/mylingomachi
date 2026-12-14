// CMUdict pronunciations for the English lessons (see /cmudict-license.txt).
import phones from './phones.json';

// Jaw opening, lip rounding (+) or spreading (-), lower lip tuck against upper teeth.
export type Shape = readonly [number, number, number];
const poses: Record<string,Shape> = {
  rest:[0,0,0], seal:[0,.08,0], a:[.94,-.05,0], e:[.55,-.46,0], i:[.29,-.72,0],
  o:[.73,.74,0], u:[.32,1,0], f:[.12,-.1,1], s:[.13,-.42,.23], t:[.23,-.13,0],
  r:[.25,.51,0], n:[.12,0,0], k:[.34,.01,0], sh:[.22,.36,.18],
};
const dictionary:Record<string,string>={
  ...phones, "bella's":"B EH1 L AH0 Z", busan:"B UW1 S AA2 N", hallasan:"HH AA L AA S AA N",
  himss:"HH IH M Z", minsu:"M IH N S UW", skydeck:"S K AY D EH K", wi:"W AY", cafe:"K AE F EY",
};
const numbers=['zero','one','two','three','four','five','six','seven','eight','nine'];
const arp:Record<string,string>={
  AA:'a', AE:'a', AH:'a', AO:'o', AW:'a u', AY:'a i', EH:'e', ER:'r', EY:'e i',
  IH:'i', IY:'i', OW:'o u', OY:'o i', UH:'u', UW:'u', B:'seal', P:'seal', M:'seal',
  F:'f', V:'f', CH:'sh', SH:'sh', ZH:'sh', JH:'sh', S:'s', Z:'s', T:'t', D:'t',
  TH:'t', DH:'t', N:'n', NG:'n', K:'k', G:'k', R:'r', L:'t', W:'u', HH:'k', Y:'i',
};
const kana = ['あかがさざただなはばぱまやらわぁゃゎ', 'いきぎしじちぢにひびぴみりぃ',
  'うくぐすずつづぬふぶぷむゆるぅゅゔ', 'えけげせぜてでねへべぺめれぇ', 'おこごそぞとどのほぼぽもよろをぉょ'];
export type CueSheet=[string,Array<[number,string]>];
const phonemes:Record<string,string>={
  // Japanese full-context labels include palatalised consonants and
  // devoiced vowels, in addition to the English IPA inventory below.
  N:'n',I:'i',U:'u',A:'a',E:'e',O:'o',r:'t',y:'i',hy:'k',ny:'n',my:'seal',by:'seal',
  py:'seal',ky:'k',gy:'k',ry:'t',ts:'s',sh:'sh',ch:'sh',dy:'t',ty:'t',
  cl:'rest',pau:'rest',sil:'rest',
  p:'seal',b:'seal',m:'seal',f:'f',v:'f',w:'u',ʊ:'u',u:'u',o:'o',ɔ:'o',
  i:'i',ɪ:'i',j:'i',e:'e',ɛ:'e',æ:'a',a:'a',ɑ:'a',ɒ:'o',ʌ:'a',ə:'e',ɜ:'r',
  ɹ:'r',ɚ:'r',ɝ:'r',s:'s',z:'s',ʃ:'sh',ʒ:'sh',d:'t',t:'t',l:'t',ð:'t',θ:'t',
  ɾ:'t',ᵻ:'i',ɐ:'a',n:'n',ŋ:'n',k:'k',g:'k',ɡ:'k',h:'k',
};
interface Key { ms:number; char:number; pose:Shape }

function score(text:string, japanese:boolean) {
  const keys:Key[]=[];
  let ms=0;
  function add(i:number,id:string,length:number) {
    keys.push({ms,char:i,pose:poses[id]});
    ms+=length;
  }
  if (japanese) {
    const hira=text.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
    let last='rest';
    for(let i=0;i<hira.length;i++){
      const ch=hira[i];
      if (/[、。！？?!,.\s]/.test(ch)) {add(i,'rest',ch==='、'?180:245); continue;}
      if(ch==='ー'){add(i,last,107);continue;}
      if(ch==='ん'||ch==='っ'){add(i,ch==='ん'?'n':'rest',98);continue;}
      const small=/[ゃゅょぁぃぅぇぉ]/.test(hira[i+1]);
      const v=small ? hira[i+1] : ch;
      const vowel='aiueo'[kana.findIndex(k=>k.includes(v))] || 'e';
      const onset=/[まみむめもばびぶべぼぱぴぷぺぽ]/.test(ch)?'seal':
        /[しじち]/.test(ch)?'sh':/[すせそさざずぜぞ]/.test(ch)?'s':
        /[かきくけこがぎぐげご]/.test(ch)?'k':ch==='ふ'?'f':/[あいうえお]/.test(ch)?null:'t';
      if (onset) add(i,onset,onset==='seal'?55:43);
      add(i,vowel,onset?86:124);
      if(small)i++;
      last=vowel;
    }
  } else {
    const normalized=text.toLowerCase().replaceAll('’',"'").replaceAll('é','e');
    for(const token of normalized.matchAll(/[a-z]+(?:'[a-z]+)?|\d|[.,!?;:]/g)){
      const word=token[0], index=token.index!;
      if (/^[.,!?;:]$/.test(word)) {add(index,'rest',word===','?155:230);continue;}
      const symbols=dictionary[numbers[+word]??word]?.split(' ') ?? [...word.toUpperCase()];
      for(const s of symbols){
        const code=s.replace(/\d/,'');
        const ids=(arp[code]??'t').split(' ');
        const length=/1/.test(s)?125:/0|2/.test(s)?86:/^[BMP]$/.test(code)?76:62;
        for(const id of ids) add(index,id,length/ids.length);
      }
    }
  }
  add(text.length,'rest',0);
  return keys;
}

// Web Speech exposes word starts, not the output waveform. Anchor each word
// to its actual callback, using the speech rate between callbacks.
export class Articulation {
  private keys:Key[];
  private at=0;
  private start=0;
  private base=0;
  private rate:number;
  private tempo=1;
  private stopped=false;
  private audio?:HTMLMediaElement;
  get movie(){
    return !this.stopped && this.audio instanceof HTMLVideoElement ? this.audio : undefined;
  }
  private envelope='';
  constructor(text:string, private japanese:boolean, rate:number){
    this.keys=score(text,japanese);
    this.rate=rate;
  }
  // Local clips have their own audio clock. Both languages use
  // the actual duration predictions used by the speech synthesizer.
  follow(audio:HTMLMediaElement,[energy,marks]:CueSheet){
    this.audio=audio;
    this.envelope=energy;
    const total=energy.length*25;
    if(marks.length){
      this.keys=[];
      for(const [ms,symbol] of marks){
        if(['ˈ','ˌ','ː','_'].includes(symbol))continue;
        const id=this.japanese && symbol==='j'?'sh':phonemes[symbol]??'rest';
        this.keys.push({ms:Math.min(total,ms),char:0,pose:poses[id]});
      }
      this.keys.push({ms:total,char:0,pose:poses.rest});
    }else{
      // Japanese morae are fitted to voiced regions. Long pauses between
      // clauses take no time out of the vowel animation.
      const voiced:number[]=[];
      for(let i=0;i<energy.length;i++){
        if(energy.slice(Math.max(0,i-2),i+3).match(/[1-9]/))voiced.push(i*25);
      }
      const last=this.keys.at(-1)!.ms;
      if(last && voiced.length)for(const k of this.keys){
        k.ms=voiced[Math.floor(k.ms/last*voiced.length)]??total;
      }
    }
  }
  begin(now=performance.now()){this.start=this.at=now;}
  end(){this.stopped=true;}
  align(char:number,now=performance.now()){
    const next=this.keys.find(k=>k.char>=char);
    if(!next || next.ms<this.base || this.stopped) return;
    const elapsed=now-this.start;
    if(elapsed>220 && next.ms>0) this.tempo=Math.min(1.5,Math.max(.65,next.ms/(elapsed*this.rate)));
    this.at=now;
    this.base=next.ms;
  }
  sample(now=performance.now()):Shape {
    if(this.stopped) return poses.rest;
    const time=this.audio?Math.max(0,this.audio.currentTime*1000-36):this.base+(now-this.at)*this.rate*this.tempo;
    if(this.audio){
      const i=Math.floor(time/25);
      if(!/[1-9]/.test(this.envelope.slice(Math.max(0,i-1),i+2)))return poses.rest;
    }
    const i=this.keys.findIndex(k=>k.ms>time);
    if(i<=0) return poses.rest;
    const a=this.keys[i-1],b=this.keys[i];
    const lead=Math.min(47,(b.ms-a.ms)*.60);
    let u=Math.max(0,1-(b.ms-time)/lead);
    u=u*u*(3-2*u);
    return [a.pose[0]*(1-u)+b.pose[0]*u,a.pose[1]*(1-u)+b.pose[1]*u,a.pose[2]*(1-u)+b.pose[2]*u];
  }
}
