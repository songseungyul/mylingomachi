// Japanese text-to-speech with the browser's own voices (Web Speech API):
// free, no server. Quality depends on the device (Chrome/Edge/Android are good).

let japaneseVoice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ja'));
  // prefer the higher-quality online voices when the browser offers them
  return voices.find((v) => /google|natural|online/i.test(v.name)) ?? voices[0] ?? null;
}

if ('speechSynthesis' in window) {
  speechSynthesis.addEventListener('voiceschanged', () => (japaneseVoice = pickVoice()));
}

export const canSpeak = () => 'speechSynthesis' in window;

/** Browser checks set this to skip waiting for voices that never play there. */
const fast = () => (window as unknown as { __machiFast?: boolean }).__machiFast === true;

export interface Voice {
  slow?: boolean;
  /** 0.5-1.5; gives each person their own voice. */
  pitch?: number;
}

/** Speaks [kana] in Japanese; resolves when speech ends (or a safe timeout). */
export function speak(kana: string, voice: Voice = {}): Promise<void> {
  if (!canSpeak() || !kana) return Promise.resolve();
  speechSynthesis.cancel();
  if (fast()) return new Promise((r) => setTimeout(r, 30));
  if (japaneseVoice === undefined) japaneseVoice = pickVoice();
  const u = new SpeechSynthesisUtterance(kana);
  u.lang = 'ja-JP';
  if (japaneseVoice) u.voice = japaneseVoice;
  u.rate = voice.slow ? 0.6 : 0.95;
  u.pitch = voice.pitch ?? 1;
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    // some browsers never fire "end"; never wait longer than the text needs
    const timer = setTimeout(done, 1500 + kana.length * 250);
    u.onend = done;
    u.onerror = done;
    speechSynthesis.speak(u);
  });
}

export const stopSpeaking = () => canSpeak() && speechSynthesis.cancel();

export const pause = (ms: number) => new Promise((r) => setTimeout(r, fast() ? 10 : ms));
