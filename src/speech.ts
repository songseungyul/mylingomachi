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

/** Speaks [kana] in Japanese; resolves when speech ends (or a safe timeout). */
export function speak(kana: string, slow = false): Promise<void> {
  if (!canSpeak() || !kana) return Promise.resolve();
  speechSynthesis.cancel();
  if (japaneseVoice === undefined) japaneseVoice = pickVoice();
  const u = new SpeechSynthesisUtterance(kana);
  u.lang = 'ja-JP';
  if (japaneseVoice) u.voice = japaneseVoice;
  u.rate = slow ? 0.6 : 0.95;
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
