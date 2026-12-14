// Text-to-speech in the trip's language (Japanese or American English) with
// the browser's own voices (Web Speech API): free, no server. Quality depends
// on the device (Chrome/Edge/Android are good).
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
  onStart?: () => void;
  /** 0.5-1.5; gives each person their own voice. */
  pitch?: number;
}

/** Speaks [text] (Japanese: kana) in the trip's language; resolves when speech ends (or a safe timeout). */
export function speak(text: string, voice: Voice = {}): Promise<void> {
  if (!canSpeak() || !text) return Promise.resolve();
  speechSynthesis.cancel();
  if (fast()) {
    voice.onStart?.();
    return new Promise((r) => setTimeout(r, 30));
  }
  const tag = speechTag();
  if (!voiceFor.has(tag)) voiceFor.set(tag, pickVoice(tag));
  const chosen = voiceFor.get(tag);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = tag;
  if (chosen) u.voice = chosen;
  u.rate = voice.slow ? 0.6 : 0.95;
  u.pitch = voice.pitch ?? 1;
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    // some browsers never fire "end"; never wait longer than the text needs
    const timer = setTimeout(done, 1500 + text.length * (tag === 'ja-JP' ? 250 : 110));
    u.onstart = () => voice.onStart?.();
    u.onend = done;
    u.onerror = done;
    speechSynthesis.speak(u);
  });
}

export const stopSpeaking = () => canSpeak() && speechSynthesis.cancel();

export const pause = (ms: number) => new Promise((r) => setTimeout(r, fast() ? 10 : ms));
