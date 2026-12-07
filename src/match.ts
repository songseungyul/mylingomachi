// Did the learner say the phrase? Same rule as the Mylingo app
// (lib/engine/speech_match.dart): compare what the recognizer heard with the
// phrase as displayed (kanji) and as the kana TTS reads, after folding away
// spaces, punctuation and katakana/hiragana; pass at 75% similarity.
// Additions for the web recognizer: digits are read as kanji numbers
// ("4日" = "四日"), Latin letters ignore case, and a few loanwords the
// recognizer spells in English are folded back ("Wi-Fi" = "ワイファイ").
import { type Item, jaDisplay } from './content';

export const PASS_MARK = 0.75;

const IGNORED = /[\s、。，．,.!?！？・「」『』〜~ー\-]/g;
const ALIASES: [RegExp, string][] = [[/wi-?fi/gi, 'わいふぁい']];
const DIGITS = '〇一二三四五六七八九';

/** 300 -> 三百, 4 -> 四, 10 -> 十 (up to 9999). */
function kanjiNumber(n: number): string {
  if (n === 0) return '〇';
  if (n >= 10000) return String(n);
  let out = '';
  for (const [unit, mark] of [
    [1000, '千'],
    [100, '百'],
    [10, '十'],
  ] as const) {
    const d = Math.floor(n / unit) % 10;
    if (d) out += (d > 1 ? DIGITS[d] : '') + mark;
  }
  const ones = n % 10;
  return ones ? out + DIGITS[ones] : out;
}

export function normalizeJa(s: string): string {
  let t = s.normalize('NFKC').toLowerCase(); // full-width digits/letters -> ASCII
  for (const [re, to] of ALIASES) t = t.replace(re, to);
  t = t.replace(/\d+/g, (m) => kanjiNumber(Number(m)));
  t = t.replace(IGNORED, '');
  let out = '';
  for (const ch of t) {
    const c = ch.codePointAt(0)!;
    out += c >= 0x30a1 && c <= 0x30f6 ? String.fromCodePoint(c - 0x60) : ch;
  }
  return out;
}

function levenshtein(a: string, b: string): number {
  const s = [...a];
  const t = [...b];
  let prev = Array.from({ length: t.length + 1 }, (_, i) => i);
  for (let i = 1; i <= s.length; i++) {
    const cur = [i];
    for (let j = 1; j <= t.length; j++) {
      cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[t.length];
}

/** 0..1, where 1 means identical after normalizing. */
export function similarity(a: string, b: string): number {
  const x = normalizeJa(a);
  const y = normalizeJa(b);
  if (!x && !y) return 1;
  return 1 - levenshtein(x, y) / Math.max([...x].length, [...y].length);
}

/** Best similarity between anything heard and the phrase (kanji or kana form). */
export function bestMatch(target: Item, heard: string[]): number {
  let best = 0;
  for (const h of heard) for (const form of [jaDisplay(target), target.tts]) best = Math.max(best, similarity(h, form));
  return best;
}

export const spokenCorrectly = (target: Item, heard: string[]) => bestMatch(target, heard) >= PASS_MARK;
