// What the learner has done on the trip, kept in this browser only.

const KEY = 'mylingomachi:v2';

export interface Settings {
  /** Show the Japanese text under the 한글 발음. */
  showJapanese: boolean;
  /** On my turn, show the 한글 발음 right away (off: only the meaning, 발음 on hint). */
  showPron: boolean;
  /** Start listening by itself when it is my turn. */
  autoMic: boolean;
}

interface Saved {
  /** dialogue id -> best accuracy (0-100) */
  done: Record<string, number>;
  /** Furthest chapter reached (index into the trip). */
  reached: number;
  /** Chapter the learner is in now. */
  chapter: number;
  settings: Settings;
}

const fresh = (): Saved => ({
  done: {},
  reached: 0,
  chapter: 0,
  settings: { showJapanese: true, showPron: true, autoMic: true },
});

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Saved>;
      const base = fresh();
      return { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
    }
  } catch {
    // private mode or blocked storage: start fresh, nothing breaks
  }
  return fresh();
}

let state = load();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage unavailable: progress lasts for this visit only
  }
}

export const progress = {
  isDone: (dialogueId: string) => dialogueId in state.done,
  best: (dialogueId: string) => state.done[dialogueId],
  finish(dialogueId: string, accuracy: number) {
    state.done[dialogueId] = Math.max(accuracy, state.done[dialogueId] ?? 0);
    save();
  },
  get chapter() {
    return state.chapter;
  },
  get reached() {
    return state.reached;
  },
  goTo(chapter: number) {
    state.chapter = chapter;
    state.reached = Math.max(state.reached, chapter);
    save();
  },
  get started() {
    return state.reached > 0 || Object.keys(state.done).length > 0;
  },
  get settings(): Readonly<Settings> {
    return state.settings;
  },
  set<K extends keyof Settings>(key: K, value: Settings[K]) {
    state.settings[key] = value;
    save();
  },
  reset() {
    const settings = state.settings;
    state = { ...fresh(), settings };
    save();
  },
};
