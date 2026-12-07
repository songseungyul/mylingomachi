// Which conversations the learner finished, kept in this browser only.

const KEY = 'mylingomachi:v1';

interface Saved {
  /** dialogue id -> best accuracy (0-100) */
  done: Record<string, number>;
  showJapanese: boolean;
}

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { done: {}, showJapanese: true, ...(JSON.parse(raw) as Partial<Saved>) };
  } catch {
    // private mode or blocked storage: start fresh, nothing breaks
  }
  return { done: {}, showJapanese: true };
}

const state = load();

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
  get showJapanese() {
    return state.showJapanese;
  },
  set showJapanese(value: boolean) {
    state.showJapanese = value;
    save();
  },
};
