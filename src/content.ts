// Lesson content from Mylingo (vendor/mylingo, synced to public/content by
// scripts/sync-content.mjs). Shapes follow Mylingo's docs/레슨-형식.md
// (Japanese) and docs/영어-레슨-형식.md (English). Both are read into one
// item shape, so the conversation window works the same for either.
import type { Lang } from './lang';

export interface Item {
  id: string;
  ko: string;
  /** The phrase as shown: Japanese without chunk spaces, or the English sentence. */
  text: string;
  /** What the voice reads (Japanese: kana). */
  tts: string;
  /** Japanese only: Korean-letter pronunciation, chunks separated by spaces. */
  pron?: string;
  /** English only: the sentence in blocks, with each block's role (S V O …). */
  blocks?: string[];
  roles?: string[];
  /** English only: other right ways to say it. */
  alt?: string[];
  kind?: string;
  situation?: string;
  note?: string;
  /** Items never offered as wrong options for this one (they would also fit). */
  avoid?: string[];
}

/** An item or inline line as stored in the content files. */
interface RawText {
  id?: string;
  ko?: string;
  ja?: string;
  tts?: string;
  pron?: string;
  en?: string;
  roles?: string;
  alt?: string[];
  kind?: string;
  situation?: string;
  note?: string;
  avoid?: string[];
}

export interface Line extends RawText {
  speaker: 'me' | 'other';
  /** A lesson item by id, or the line itself inline. */
  item?: string;
}

export interface Dialogue {
  id: string;
  title: string;
  situation: string;
  lines: Line[];
}

export interface Unit {
  id: string;
  order: number;
  section: number;
  title: string;
  items: Item[];
  dialogues?: Dialogue[];
}

function toItem(raw: RawText, id: string): Item {
  const base = { id, ko: raw.ko ?? '', kind: raw.kind, situation: raw.situation, note: raw.note, avoid: raw.avoid };
  if (raw.en !== undefined) {
    const blocks = raw.en.split('|').map((b) => b.trim());
    const text = blocks.join(' ');
    return { ...base, text, tts: text, blocks, roles: raw.roles?.split(/\s+/), alt: raw.alt };
  }
  return { ...base, text: (raw.ja ?? '').replace(/\s+/g, ''), tts: raw.tts ?? '', pron: raw.pron ?? '' };
}

export class Course {
  readonly itemById = new Map<string, Item>();
  readonly dialogueById = new Map<string, { unit: Unit; dialogue: Dialogue }>();

  constructor(
    readonly lang: Lang,
    readonly units: Unit[],
  ) {
    for (const unit of units) {
      for (const item of unit.items) this.itemById.set(item.id, item);
      for (const dialogue of unit.dialogues ?? []) this.dialogueById.set(dialogue.id, { unit, dialogue });
    }
  }

  /** The item a dialogue line says: a lesson item, or the inline line. */
  lineItem(dialogue: Dialogue, index: number): Item {
    const line = dialogue.lines[index];
    if (line.item) {
      const item = this.itemById.get(line.item);
      if (!item) throw new Error(`unknown item ${line.item} in ${dialogue.id}`);
      return item;
    }
    return toItem(line, `${dialogue.id}#${index}`);
  }
}

export async function loadCourse(lang: Lang): Promise<Course> {
  const response = await fetch(`${import.meta.env.BASE_URL}content/${lang}.json`);
  if (!response.ok) throw new Error(`content/${lang}.json: ${response.status}`);
  const data = (await response.json()) as { units: (Omit<Unit, 'items'> & { items: (RawText & { id: string })[] })[] };
  const units = data.units.map((u) => ({ ...u, items: u.items.map((raw) => toItem(raw, raw.id)) }));
  return new Course(lang, units);
}

const words = (s: string) => s.toLowerCase().replace(/[,.?!“”]/g, ' ').trim().split(/\s+/);

/** True when one text contains the other as whole words ("괜찮아요" in "아니에요, 괜찮아요"). */
export function overlaps(a: string, b: string): boolean {
  const [long, short] = words(a).length >= words(b).length ? [words(a), words(b)] : [words(b), words(a)];
  for (let i = 0; i + short.length <= long.length; i++) {
    if (short.every((w, j) => long[i + j] === w)) return true;
  }
  return false;
}

/** What the learner says, in letters they read: 한글 발음 (Japanese) or the sentence (English). */
const said = (i: Item) => i.pron || i.text;

/**
 * Up to [n] wrong options for [target]: items from [prefer] first (the same
 * lesson unit), then anything, never one that would also be a right answer.
 */
export function distractors(course: Course, target: Item, n: number, prefer: Item[], exclude: string[] = []): Item[] {
  const usable = (i: Item) =>
    i.id !== target.id &&
    !exclude.includes(i.id) &&
    !(target.avoid ?? []).includes(i.id) &&
    !(i.avoid ?? []).includes(target.id) &&
    !overlaps(said(i), said(target)) &&
    !overlaps(i.ko, target.ko);
  const shuffle = <T>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const out: Item[] = [];
  const seen = new Set<string>();
  for (const c of [...shuffle(prefer.filter(usable)), ...shuffle([...course.itemById.values()].filter(usable))]) {
    if (out.length >= n) break;
    if (seen.has(c.ko) || seen.has(said(c))) continue;
    seen.add(c.ko);
    seen.add(said(c));
    out.push(c);
  }
  return out;
}
