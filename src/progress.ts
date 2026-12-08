// What the learner has done, per trip, kept in this browser only.

const KEY = 'mylingomachi:v3';
/** Before there were several trips: the Fukuoka trip's progress. */
const OLD_KEY = 'mylingomachi:v2';

export interface Settings {
  /** Show the Japanese text under the 한글 발음. */
  showJapanese: boolean;
  /** On my turn, show what to say right away (off: only the meaning, the rest on hint). */
  showPron: boolean;
  /** Start listening by itself when it is my turn. */
  autoMic: boolean;
}

interface TripState {
  /** dialogue id -> best accuracy (0-100) */
  done: Record<string, number>;
  /** Furthest chapter reached (index into the trip). */
  reached: number;
  /** Chapter the learner is in now. */
  chapter: number;
}

interface Saved {
  trips: Record<string, TripState>;
  /** The trip picked last time. */
  last: string;
  settings: Settings;
}

const freshTrip = (): TripState => ({ done: {}, reached: 0, chapter: 0 });
const fresh = (): Saved => ({
  trips: {},
  last: 'fukuoka',
  settings: { showJapanese: true, showPron: true, autoMic: true },
});

function load(): Saved {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Saved>;
      return { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
    }
    const old = localStorage.getItem(OLD_KEY);
    if (old) {
      const saved = JSON.parse(old) as Partial<TripState> & { settings?: Partial<Settings> };
      return {
        ...base,
        trips: { fukuoka: { ...freshTrip(), done: saved.done ?? {}, reached: saved.reached ?? 0, chapter: saved.chapter ?? 0 } },
        settings: { ...base.settings, ...saved.settings },
      };
    }
  } catch {
    // private mode or blocked storage: start fresh, nothing breaks
  }
  return base;
}

let state = load();
let tripId = state.last;

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage unavailable: progress lasts for this visit only
  }
}

const trip = (): TripState => (state.trips[tripId] ??= freshTrip());

export const progress = {
  /** The trip picked last time (what the title screen opens with). */
  get lastTrip() {
    return state.last;
  },
  /** Everything below is about this trip from now on. */
  useTrip(id: string) {
    tripId = id;
    state.last = id;
    save();
  },
  isDone: (dialogueId: string) => dialogueId in trip().done,
  best: (dialogueId: string) => trip().done[dialogueId],
  finish(dialogueId: string, accuracy: number) {
    trip().done[dialogueId] = Math.max(accuracy, trip().done[dialogueId] ?? 0);
    save();
  },
  get chapter() {
    return trip().chapter;
  },
  get reached() {
    return trip().reached;
  },
  goTo(chapter: number) {
    trip().chapter = chapter;
    trip().reached = Math.max(trip().reached, chapter);
    save();
  },
  get started() {
    return trip().reached > 0 || Object.keys(trip().done).length > 0;
  },
  get settings(): Readonly<Settings> {
    return state.settings;
  },
  set<K extends keyof Settings>(key: K, value: Settings[K]) {
    state.settings[key] = value;
    save();
  },
  /** Start this trip over (the other trip and the settings stay). */
  reset() {
    state.trips[tripId] = freshTrip();
    save();
  },
};
