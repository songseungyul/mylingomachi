// Lesson content from Mylingo (vendor/mylingo, synced to public/content by
// scripts/sync-content.mjs). Shapes follow Mylingo's docs/레슨-형식.md.

export interface Item {
  id: string;
  ko: string;
  ja: string;
  tts: string;
  /** Korean-letter pronunciation, chunks separated by spaces. */
  pron: string;
  kind?: string;
  situation?: string;
  note?: string;
  /** Items never offered as wrong options for this one (they would also fit). */
  avoid?: string[];
}

export interface Line {
  speaker: 'me' | 'other';
  /** A lesson item by id, or the line itself (ko/ja/tts/pron) inline. */
  item?: string;
  ko?: string;
  ja?: string;
  tts?: string;
  pron?: string;
  avoid?: string[];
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

export class Course {
  readonly itemById = new Map<string, Item>();
  readonly dialogueById = new Map<string, { unit: Unit; dialogue: Dialogue }>();

  constructor(readonly units: Unit[]) {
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
    return {
      id: `${dialogue.id}#${index}`,
      ko: line.ko ?? '',
      ja: line.ja ?? '',
      tts: line.tts ?? '',
      pron: line.pron ?? '',
      avoid: line.avoid,
    };
  }
}

export async function loadCourse(course: 'ja' | 'en'): Promise<Course> {
  const response = await fetch(`${import.meta.env.BASE_URL}content/${course}.json`);
  if (!response.ok) throw new Error(`content/${course}.json: ${response.status}`);
  const data = (await response.json()) as { units: Unit[] };
  return new Course(data.units);
}

/** Japanese as shown on screen: chunk spaces removed. */
export const jaDisplay = (item: Item) => item.ja.replace(/\s+/g, '');

const words = (s: string) => s.replace(/[,.?!“”]/g, ' ').trim().split(/\s+/);

/** True when one text contains the other as whole words ("괜찮아요" in "아니에요, 괜찮아요"). */
export function overlaps(a: string, b: string): boolean {
  const [long, short] = words(a).length >= words(b).length ? [words(a), words(b)] : [words(b), words(a)];
  for (let i = 0; i + short.length <= long.length; i++) {
    if (short.every((w, j) => long[i + j] === w)) return true;
  }
  return false;
}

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
    !overlaps(i.pron, target.pron) &&
    !overlaps(i.ko, target.ko);
  const shuffle = <T>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const out: Item[] = [];
  const seen = new Set<string>();
  for (const c of [...shuffle(prefer.filter(usable)), ...shuffle([...course.itemById.values()].filter(usable))]) {
    if (out.length >= n) break;
    if (seen.has(c.ko) || seen.has(c.pron)) continue;
    seen.add(c.ko);
    seen.add(c.pron);
    out.push(c);
  }
  return out;
}
