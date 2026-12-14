import { filmFor } from './film';
import { Articulation, type CueSheet } from './articulation';
import { speechTag } from './lang';

const voiceFor = new Map<string, SpeechSynthesisVoice | null>();

function pickVoice(tag: string): SpeechSynthesisVoice | null {
  const all = speechSynthesis.getVoices();
  const exact = all.filter((v) => v.lang.replace('_', '-').toLowerCase() === tag.toLowerCase());
  const voices = exact.length ? exact : all.filter((v) => v.lang.toLowerCase().startsWith(tag.slice(0, 2)));
  // prefer the higher-quality online voices when the browser offers them
  return voices.find((v) => /google|natural|online/i.test(v.name)) ?? voices[0] ?? null;
}

if ('speechSynthesis' in window) {
  speechSynthesis.addEventListener('voiceschanged', () => voiceFor.clear());
}

export const canSpeak = () => 'speechSynthesis' in window;

/** Browser checks set this to skip waiting for voices that never play there. */
const fast = () => (window as unknown as { __machiFast?: boolean }).__machiFast === true;

export interface Voice {
  slow?: boolean;
  actor?:string;
  onStart?: (track:Articulation) => void;
  /** 0.5-1.5; gives each person their own voice. */
  pitch?: number;
}

type Recordings=Record<string,CueSheet>;
const banks=new Map<string,Promise<Recordings>>();
export function recordingKey(text:string,actor:string,pitch=1){
  const language=actor.slice(0,2);
  const high=language==='en' ? Number(actor.slice(2))%2 : Number(pitch>1.1);
  let code=2166136261;
  for(let i=0;i<text.length;i++) code=Math.imul(code^text.charCodeAt(i),16777619);
  return language+high+'-'+(code>>>0).toString(16);
}

let sequence=0;
let pending:(()=>void)|undefined;

async function localLine(text:string,voice:Voice,track:Articulation,token:number) {
  const key=recordingKey(text,voice.actor!,voice.pitch);
  const lang=key.slice(0,2);
  if(!banks.has(lang)){
    banks.set(lang,fetch('./voice/'+lang+'.json').then(r=>r.json()).catch(()=>{banks.delete(lang);return {}}));
  }
  const cues=(await banks.get(lang)!)[key];
  if(token!==sequence)return true;
  if(!cues)return false;
  // Sound and picture share a decoder clock, including slow playback.
  // Use the local audio and rig if this browser cannot play the movie.
  const film=filmFor(voice.actor!,key);
  if(film){
    const movie=document.createElement('video');
    movie.playsInline=true;
    movie.src=film;
    if(await playMedia(movie) || token!==sequence)return true;
  }
  return playMedia(new Audio('./voice/'+key+'.mp3'));

  function playMedia(audio:HTMLMediaElement){
    return new Promise<boolean>(resolve=>{
      audio.playbackRate=voice.slow ? .72 : 1;
      track.follow(audio,cues);
      let ended=false;
      function finish(played:boolean){
        if(ended)return;
        ended=true;
        clearTimeout(timer);
        audio.onended=audio.onerror=audio.onplaying=null;
        audio.pause();
        if(played)track.end();
        pending=undefined;
        resolve(played);
      }
      const timer=setTimeout(()=>finish(false),4000+cues[0].length*25/audio.playbackRate);
      pending=()=>finish(true);
      audio.onplaying=()=>{
        track.begin();
        voice.onStart?.(track);
      };
      audio.onended=()=>finish(true);
      audio.onerror=()=>finish(false);
      void audio.play().catch(()=>finish(false));
    });
  }
}

// Play the actor and its timing data together. Use the browser's synthesis
// for the learner's own lines and for content with no local recording yet.
export async function speak(text: string, voice: Voice = {}): Promise<void> {
  if (!text) return;
  stopSpeaking();
  const token=sequence;
  const tag=speechTag();
  const rate=voice.slow ? .6 : .95;
  const track=new Articulation(text,tag==='ja-JP',rate);
  if (fast()) {
    track.begin();
    voice.onStart?.(track);
    return new Promise((r) => setTimeout(()=>{ track.end(); r(); },30));
  }
  if(voice.actor && await localLine(text,voice,track,token))return;
  if(token!==sequence || !canSpeak())return;
  return browserLine(text,voice,tag,rate);
}

function browserLine(text:string,voice:Voice,tag:string,rate:number):Promise<void>{
  const track=new Articulation(text,tag==='ja-JP',rate);
  if (!voiceFor.has(tag)) voiceFor.set(tag, pickVoice(tag));
  const chosen = voiceFor.get(tag);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = tag;
  if (chosen) u.voice = chosen;
  u.rate = rate;
  u.pitch = voice.pitch ?? 1;
  return new Promise((resolve) => {
    let ended=false;
    const done = () => {
      if(ended)return;
      ended=true;
      track.end();
      if (pending===done) pending=undefined;
      clearTimeout(timer);
      resolve();
    };
    // some browsers never fire "end"; never wait longer than the text needs
    const timer = setTimeout(stopSpeaking, 2000 + text.length * (tag === 'ja-JP' ? 265 : 130)/rate);
    pending=done;
    u.onstart = () => {
      if(ended)return;
      track.begin();
      voice.onStart?.(track);
    };
    u.onboundary = e => { if(e.name!=='sentence')track.align(e.charIndex); };
    u.onend = done;
    u.onerror = done;
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking(){
  sequence++;
  pending?.();
  if(canSpeak())speechSynthesis.cancel();
}

export const pause = (ms: number) => new Promise((r) => setTimeout(r, fast() ? 10 : ms));
