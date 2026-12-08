// The language the current trip is in: Japanese (Fukuoka) or English
// (Chicago). Speech recognition, the voices and the answer check follow it.
export type Lang = 'ja' | 'en';

let current: Lang = 'ja';

export const lang = () => current;

export function setLang(next: Lang) {
  current = next;
}

/** BCP-47 tag for the browser's speech recognition and voices. */
export const speechTag = () => (current === 'ja' ? 'ja-JP' : 'en-US');

/** The language's name in Korean, for messages ("일본어로 말해 보세요"). */
export const langName = () => (current === 'ja' ? '일본어' : '영어');
