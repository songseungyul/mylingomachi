// Did the learner say the phrase? Same rule as the Mylingo app
// (lib/engine/speech_match.dart): compare what the recognizer heard with the
// phrase as displayed (kanji) and as the kana TTS reads, after folding away
// spaces, punctuation and katakana/hiragana; pass at 75% similarity.
// Additions for the web recognizer: digits are read as kanji numbers
// ("4日" = "四日"), Latin letters ignore case, and a few loanwords the
// recognizer spells in English are folded back ("Wi-Fi" = "ワイファイ").
//
// English follows Mylingo's lib/engine/english_speech_match.dart: words
// compared after lower-casing, removing punctuation and spelling out
// contractions and digits; pass at 80% of the words.
import type { Item } from './content';
import { lang } from './lang';

export const PASS_MARK = 0.75;
export const PASS_MARK_EN = 0.8;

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
  for (const h of heard) for (const form of [target.text, target.tts]) best = Math.max(best, similarity(h, form));
  return best;
}

// ───────── English ─────────

const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is',
  "that's": 'that is', "there's": 'there is', "we're": 'we are', "they're": 'they are',
  "i've": 'i have', "you've": 'you have', "we've": 'we have', "i'll": 'i will', "you'll": 'you will',
  "we'll": 'we will', "i'd": 'i would', "you'd": 'you would', "let's": 'let us',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not',
  "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "can't": 'cannot',
  "won't": 'will not', "haven't": 'have not', "hasn't": 'has not', "couldn't": 'could not',
  "shouldn't": 'should not', "how's": 'how is', "what's": 'what is', "where's": 'where is',
};
const NUMBERS: Record<string, string> = {
  '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six',
  '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', '11': 'eleven', '12': 'twelve',
  '20': 'twenty', '30': 'thirty',
};
const SPELLINGS: Record<string, string> = { ok: 'okay', 'wi-fi': 'wifi' };

/** Lower case, no punctuation, contractions and small digits spelled out. */
export function normalizeEn(s: string): string[] {
  const t = s
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/é/g, 'e')
    .replace(/-/g, '')
    .replace(/[^a-z0-9' ]/g, ' ');
  const out: string[] = [];
  for (const w of t.trim().split(/\s+/)) {
    const word = w.replace(/^'+|'+$/g, '');
    if (!word) continue;
    out.push(...(CONTRACTIONS[word] ?? NUMBERS[word] ?? SPELLINGS[word] ?? word).split(' '));
  }
  return out.join(' ').replace(/can not/g, 'cannot').replace(/'/g, '').split(' ').filter(Boolean);
}

function levenshteinWords(a: string[], b: string[]): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** 0..1 word-level similarity: one wrong word in a four-word sentence gives 0.75. */
export function similarityEn(a: string, b: string): number {
  const x = normalizeEn(a);
  const y = normalizeEn(b);
  if (!x.length && !y.length) return 1;
  return 1 - levenshteinWords(x, y) / Math.max(x.length, y.length);
}

function score(target: Item, heard: string[]) {
  if (lang() !== 'en') return bestMatch(target, heard);
  const forms = [target.text, ...(target.alt ?? [])];
  return Math.max(0, ...heard.flatMap(h => forms.map(form => similarityEn(h, form))));
}

export function spokenCorrectly(target: Item, heard: string[]): boolean {
  return score(target, heard) >= (lang() === 'en' ? PASS_MARK_EN : PASS_MARK);
}

// Short, unambiguous requests are accepted only when the corresponding
// choice is actually available. Keep the lesson's stricter grading elsewhere.
const intents: [RegExp, RegExp][] = [
  [/^二人です/, /^(?:二人|二名|ふたり|にめい)(?:です|でお願いします|でおねがいします)?$/],
  [/^三人です/, /^(?:三人|三名|さんにん|さんめい)(?:です|でお願いします|でおねがいします)?$/],
  [/^てぶる席/, /^てぶる(?:席|せき)?(?:で|を)?(?:お願いします|おねがいします|ください)?$/],
  [/^まぐろ/, /^(?:まぐろ|鮪)(?:は|ありますか|はありますか)?$/],
  [/^さもん/, /^さもん(?:で|を)?(?:お願いします|おねがいします|ください)?$/],
  [/^一皿/, /^(?:一皿|ひとさら)(?:で|を)?(?:お願いします|おねがいします|ください)?$/],
  [/^二皿/, /^(?:二皿|ふたさら)(?:で|を)?(?:お願いします|おねがいします|ください)?$/],
  [/^現金/, /^(?:現金|げんきん)(?:で)?(?:お願いします|おねがいします|払います|はらいます)?$/],
  [/^かど/, /^(?:くれじっと)?かど(?:で)?(?:お願いします|おねがいします|払います|はらいます)?$/],
  [/^紅茶を/, /^(?:紅茶|こうちゃ)(?:を)?(?:一つ|ひとつ)?(?:ください|お願いします|おねがいします)?$/],
  [/^こひを/, /^こひ(?:を)?(?:一つ|ひとつ)?(?:ください|お願いします|おねがいします)?$/],
  [/^海鮮丼を二つ/, /^(?:海鮮丼|かいせんどん)?(?:を)?(?:二つ|ふたつ|二個)(?:お願いします|おねがいします|ください)?$/],
  [/^海鮮丼を三つ/, /^(?:海鮮丼|かいせんどん)?(?:を)?(?:三つ|みっつ|三個)(?:お願いします|おねがいします|ください)?$/],
  [/window seat/, /^(?:i would like |can i get )?(?:a )?window(?: seat)?(?: please)?$/],
  [/aisle seat/, /^(?:i would like |can i get )?(?:an )?aisle(?: seat)?(?: please)?$/],
  [/coffee/, /^(?:a )?coffee(?: please)?$/],
  [/water/, /^(?:some )?water(?: please)?$/],
  [/salad/, /^(?:a |the )?salad(?: please)?$/],
  [/steak/, /^(?:the )?steak(?: please)?$/],
  [/to go/, /^to go(?: please)?$/],
  [/three people at eight/, /^(?:a table for )?three(?: people)? at eight(?: please)?$/],
  [/two people at seven/, /^(?:a table for )?two(?: people)? at seven(?: please)?$/],
];

function intentScore(answer: Item, input: string) {
  const normalize = (text: string) => lang()==='ja' ? normalizeJa(text) : normalizeEn(text).join(' ');
  const prompt = normalize(answer.text), speech = normalize(input);
  return intents.some(([match,request])=>match.test(prompt) && request.test(speech)) ? 1 : score(answer, [input]);
}

// 二人です and 三人です are close enough to pass the same threshold.
// Prefer the strongest match to the recognizer's first viable transcript.
export function spokenReply(answer: Item, alternative: Item | undefined, heard: string[]) {
  if (!alternative) return spokenCorrectly(answer, heard) ? answer : null;
  for (const transcript of heard) {
    const a = intentScore(answer,transcript), b = intentScore(alternative,transcript);
    // If only the number differs, guessing an unoffered quantity would
    // give the wrong order while still passing the fuzzy threshold.
    if (a === b && normalizeJa(answer.text).replace(/[一二三四]/g,'#') ===
        normalizeJa(alternative.text).replace(/[一二三四]/g,'#')) continue;
    if (Math.max(a,b) >= (lang() === 'en' ? PASS_MARK_EN : PASS_MARK)) return b > a ? alternative : answer;
  }
  return null;
}
