// Speech recognition in the trip's language (Japanese or English) with the
// browser's Web Speech API (free; Chrome,
// Edge, Android Chrome and Safari). It needs a secure page: https or
// localhost. On a phone opening the dev server by its LAN address (http)
// the microphone is blocked, so the dialogue falls back to choosing.
import { speechTag } from './lang';

interface Alternative {
  transcript: string;
}
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: Alternative;
}
interface RecognitionEvent {
  readonly resultIndex: number;
  readonly results: { readonly length: number; [index: number]: RecognitionResult };
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

const Ctor = ((window as unknown as Record<string, unknown>).SpeechRecognition ??
  (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as RecognitionCtor | undefined;

export const canListen = () => !!Ctor && window.isSecureContext;

/** Why the microphone cannot be used here, in Korean, or null when it can. */
export function whyNoMic(): string | null {
  if (!Ctor) return '이 브라우저는 음성 인식을 지원하지 않아요. Chrome이나 Edge, 안드로이드 Chrome에서 열어 주세요.';
  if (!window.isSecureContext) return '마이크는 https 주소에서만 쓸 수 있어요. (localhost 또는 배포된 주소로 열어 주세요)';
  return null;
}

export interface Heard {
  /** Everything the recognizer offered, best first. Empty: nothing heard. */
  texts: string[];
  /** 'denied' when the microphone is blocked; other recognizer errors as-is. */
  error?: string;
}

let current: Recognition | null = null;
let onMic:(active:boolean)=>void=()=>{};
export function watchMicrophone(callback:typeof onMic){onMic=callback;}
function release(rec:Recognition){
  if(current!==rec)return;
  current=null;
  onMic(false);
}

/** Listens for one utterance. [onPartial] gets the words as they come in. */
export function listenOnce(onPartial: (text: string) => void, onStopped: () => void): Promise<Heard> {
  stopListening();
  if (!Ctor) return Promise.resolve({ texts: [], error: 'unsupported' });
  const rec = new Ctor();
  current = rec;
  rec.lang = speechTag();
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 5;
  return new Promise((resolve) => {
    const finals: string[] = [];
    let partial = '';
    let error: string | undefined;
    // the recognizer normally stops by itself after a pause; never hang
    const timer = setTimeout(() => rec.stop(), 12000);
    rec.onresult = (e) => {
      partial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) for (let k = 0; k < r.length; k++) finals.push(r[k].transcript);
        else partial += r[0].transcript;
      }
      onPartial(finals[0] ?? partial);
    };
    rec.onspeechend = () => onStopped();
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') error = 'denied';
      else if (e.error !== 'no-speech' && e.error !== 'aborted') error = e.error;
    };
    rec.onend = () => {
      clearTimeout(timer);
      release(rec);
      const texts = finals.length ? finals : partial ? [partial] : [];
      resolve({ texts: [...new Set(texts.map((t) => t.trim()).filter(Boolean))], error });
    };
    try {
      onMic(true);
      rec.start();
    } catch {
      clearTimeout(timer);
      release(rec);
      resolve({ texts: [], error: 'start-failed' });
    }
  });
}

export function stopListening() {
  if (current) {
    try {
      current.abort();
    } catch {
      // already stopped
    }
    if(current)release(current);
  }
}
