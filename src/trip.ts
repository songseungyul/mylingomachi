// A trip: places in order, each a 3D place (src/world/places) with people
// to talk to, in one language. A person plays one or more conversations in
// turn (dialogue ids from the trip's course: Mylingo's own, or this app's
// trip lines in content/trip/<lang>.json).
import type { Lang } from './lang';
import { night } from './trips/night';
import { chicago } from './trips/chicago';
import { fukuoka } from './trips/fukuoka';
import { english1, english2, english3, english4 } from './trips/english';
import { life1, life2, life3, life4 } from './trips/life';
import type { Look } from './world/kit';
import type { Place } from './world/place';

export interface NpcDef {
  /** Also the key of their spot in the place. */
  id: string;
  name: string;
  /** Index in the Japanese scene atlas. Phone calls have no portrait. */
  portrait?: number;
  look: Look;
  dialogues: string[];
  /** Must be talked to before moving on. */
  required?: boolean;
  /** TTS voice pitch for variety (1 = normal). */
  pitch?: number;
  /** On the phone: a ringing phone stands in their spot (name it like '친구 (전화)'). */
  phone?: boolean;
}

export interface Chapter {
  /** The place's name in the trip's language. */
  local: string;
  ko: string;
  /** How the local name sounds, in 한글 ('' when the name is already Korean: a place in Seoul). */
  pron: string;
  day: string;
  build: () => Place;
  npcs: NpcDef[];
  /** Conversations (counted per dialogue) needed before the exit opens. 'required': every required NPC. */
  toLeave: 'required' | number;
  exit: { label: string; icon: string; travel: string };
  /** One line shown on the transition card when arriving. */
  arrive: string;
  /** A shorter name for the route list, when the real one is long. */
  short?: { local: string; ko: string };
  /** Who walks behind you here, if not the trip's usual company. */
  party?: Look[];
}

export interface Trip {
  id: string;
  lang: Lang;
  flag: string;
  title: string;
  /** '일본어' / '영어' (on the trip picker). */
  langLabel: string;
  /** Title screen text (may hold <b> and <br />). */
  sub: string;
  /** What to say for the microphone check, as shown. */
  micTest: string;
  chapters: Chapter[];
  /** Who walks behind you. */
  party: Look[];
  me: Look;
  ending: { kicker: string; title: string; stay: string };
}

export const trips: Trip[] = [fukuoka, chicago, life1, life2, life3, life4, english1, english2, english3, english4, night];

export const tripById = (id: string) => trips.find((t) => t.id === id) ?? trips[0];
