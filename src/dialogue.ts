// The conversation window (HTML over the 3D world, so Korean, Japanese and
// English render sharply). The other person speaks (voice + 한글 발음 or the
// English sentence + 뜻); on my turn I answer out loud into the microphone and
// the recognizer checks it (same rules as Mylingo's speaking checks). If the
// microphone cannot be used, or after a few misses, I can pick the answer
// from four options instead.
import { type Course, type Dialogue, type Item, type Unit, distractors } from './content';
import { lang, langName } from './lang';
import { canListen, listenOnce, stopListening, whyNoMic } from './listen';
import { spokenReply } from './match';
import { progress } from './progress';
import { pause, speak, stopSpeaking } from './speech';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export interface DialogueResult {
  completed: boolean;
  accuracy: number;
}

export type SpeakerMotion = 'speak' | 'listen' | 'bow';

export interface Speaker {
  onLine?: (index: number) => void;
  onEffect?: (effect: string) => void;
  practice?: boolean;
  motion?: (state: SpeakerMotion, track?:import('./articulation').Articulation) => void;
  name: string;
  pitch?: number;
  actor?:string;
}

type TurnResult =
  | { how: 'spoken'; heard: string; reply: Item }
  | { how: 'chosen'; correct: boolean; reply: Item }
  | { how: 'missed'; reply: Item };

const MAX_TRIES = 3;

export class DialogueWindow {
  private readonly root = $('dialogue');
  private readonly log = $('dlg-log');
  private readonly panel = $('dlg-panel');
  private closed = true;
  private meal = '';
  private lastLine?: Item;

  private resolve: ((r: DialogueResult) => void) | null = null;
  private speaker: Speaker = { name: '' };
  /** Space / Enter do whatever the panel offers right now. */
  private keyAction: (() => void) | null = null;
  /** The microphone worked once this visit: later turns may start listening by themselves. */
  private micWorked = false;
  /** The microphone is blocked or missing: answer by choosing. */
  private micBroken = !canListen();

  constructor(private course: Course) {
    $('dlg-history').addEventListener('click', () => {
      const expanded = this.root.classList.toggle('history');
      $('dlg-history').setAttribute('aria-expanded', String(expanded));
      this.log.scrollTop = this.log.scrollHeight;
    });
    $('dlg-ko').addEventListener('click', () => {
      const hide = this.root.classList.toggle('no-translation');
      $('dlg-ko').setAttribute('aria-pressed', String(!hide));
    });
    $('dlg-close').addEventListener('click', () => this.close(false, 0));
    document.addEventListener('keydown', (e) => {
      if (this.closed) return;
      if (e.key === 'Escape') this.close(false, 0);
      else if ((e.code === 'Space' || e.code === 'Enter') && this.keyAction && !(e.target as HTMLElement).closest('button')) {
        e.preventDefault();
        this.keyAction();
      }
    });
  }

  enterPlace() {
    this.meal = '';
  }

  /** Another trip (language) was picked. */
  setCourse(course: Course) {
    this.course = course;
  }

  /** The microphone test on the title screen worked: listen by itself from now on. */
  markMicWorked() {
    this.micWorked = true;
    this.micBroken = false;
  }

  get isOpen() {
    return !this.closed;
  }

  /** Plays [dialogueId]; resolves when the window closes. */
  open(dialogueId: string, speaker: Speaker): Promise<DialogueResult> {
    const found = this.course.dialogueById.get(dialogueId);
    if (!found) throw new Error(`unknown dialogue ${dialogueId}`);
    const { unit, dialogue } = found;
    this.closed = false;
    this.speaker = speaker;
    this.lastLine = undefined;
    this.root.classList.remove('history');
    $('dlg-history').setAttribute('aria-expanded', 'false');
    $('dlg-title').textContent = `${speaker.name} · ${dialogue.title}`;
    $('dlg-situation').textContent = dialogue.situation;
    this.log.replaceChildren();
    this.panel.replaceChildren();
    this.root.classList.remove('hidden');
    const done = new Promise<DialogueResult>((r) => (this.resolve = r));
    void this.run(dialogue, this.sayable(unit));
    return done;
  }

  /** Everything I could say in [unit]: its items and the inline lines of mine in its dialogues (likely wrong options). */
  private sayable(unit: Unit): Item[] {
    const inline = (unit.dialogues ?? []).flatMap((d) => d.lines.flatMap((l, i) => (l.speaker === 'me' && !l.item ? [this.course.lineItem(d, i)] : [])));
    return [...unit.items, ...inline];
  }

  private close(completed: boolean, accuracy: number) {
    if (this.closed) return;
    this.closed = true;
    this.keyAction = null;
    stopSpeaking();
    stopListening();
    this.root.classList.add('hidden');
    this.resolve?.({ completed, accuracy });
    this.resolve = null;
  }

  private async speakOther(text: string, slow = false) {
    const speaker = this.speaker;
    await speak(text, {
      pitch: speaker.pitch, actor:speaker.actor, slow,
      onStart: track => {
        if (!this.closed && this.speaker === speaker) speaker.motion?.('speak',track);
      },
    });
  }

  private async run(dialogue: Dialogue, unitItems: Item[]) {
    let turns = 0, right = 0, spoken = 0;
    const session = this.speaker;
    const live = () => !this.closed && session === this.speaker;
    const routes = session.practice ? undefined : this.course.branches.routes[dialogue.id];
    const effects = new Set<string>();
    let lastResponse: Item | undefined;
    let tookBranch = false;
    if (!session.practice) await pause(1050);

    const other = async (item: Item) => {
      lastResponse = item;
      this.addBubble(item, false);
      this.panel.replaceChildren(el('div', 'dlg-wait', '🔈 ' + session.name + '의 말을 들어 보세요…'));
      this.keyAction = null;
      await this.speakOther(item.tts);
      if (!live()) return;
      session.motion?.('listen');
      await pause(300);
    };

    // Spoken replies and the no-mic path resolve to the same authored turn.
    const ask = async (item: Item, alternative?: Item, avoid: string[] = []) => {
      session.motion?.('listen');
      const options = () => alternative ? [item, alternative]
        : shuffle([item, ...distractors(this.course, item, 3, unitItems, avoid)]);
      const result = await this.myTurn(item, options, alternative);
      if (!live()) return false;
      turns++;
      if (result.how === 'spoken') spoken++;
      if (result.how === 'spoken' || (result.how === 'chosen' && result.correct)) right++;
      lastResponse = undefined;
      const reply = result.reply;
      this.keyAction = null;
      this.panel.replaceChildren();
      this.addBubble(reply, true, result.how === 'spoken' ? result.heard : undefined);
      if (result.how !== 'spoken') await speak(reply.tts);
      await pause(250);
      return reply === alternative;
    };

    // Branches either rejoin at a later line or end the encounter. The
    // original lesson remains immutable, including when a scene is replayed.
    let cursor = 0;
    while (live() && cursor < dialogue.lines.length) {
      const i = cursor++;
      session.onLine?.(i);
      const line = dialogue.lines[i];
      const bill = dialogue.id === 'trip-d16' && i === 1 && !session.practice
        ? this.course.branches.bills?.[this.meal] : undefined;
      const key = dialogue.id + '#' + i;
      const item = bill ? this.course.phrase(bill, key) : this.course.lineItem(dialogue, i);
      if (line.speaker === 'other') {
        await other(item);
        continue;
      }
      const branch = routes?.[i];
      const alternative = branch && this.course.phrase(branch.answer, key + '-alt');
      const switched = await ask(item, alternative, line.avoid);
      if (!live()) return;
      if (!switched || !branch) continue;
      tookBranch = true;
      if (branch.effect) {
        effects.add(branch.effect);
        session.onEffect?.(branch.effect);
      }
      session.onLine?.(i+1);
      await other(this.course.phrase(branch.response, key + '-response'));
      if (!live()) return;
      if (branch.follow) {
        const [a,b] = branch.follow;
        const second = await ask(this.course.phrase(a.answer,key+'-a'), this.course.phrase(b.answer,key+'-b'));
        if (!live()) return;
        const outcome = second ? b : a;
        if (outcome.effect) session.onEffect?.(outcome.effect);
        await other(this.course.phrase(outcome.response, key + '-outcome'));
      }
      cursor = branch.resume ?? dialogue.lines.length;
    }
    if (!live()) return;
    // A final order needs an acknowledgement before displaying the score.
    // Branches that already have a reply must not receive a second ending.
    if (!lastResponse && !session.practice) {
      const ending = dialogue.id === 'trip-d10' && effects.has('tuna') ? 'trip-d10.tuna' : dialogue.id;
      const closing = this.course.branches.closings?.[ending];
      if (closing) {
        await other(this.course.phrase(closing, ending+'-closing'));
        if (!live()) return;
      }
    }
    session.onLine?.(dialogue.lines.length);
    session.motion?.('bow');
    const accuracy = turns === 0 ? 100 : Math.round((100 * right) / turns);
    this.showSummary(accuracy, spoken, turns, tookBranch || dialogue.lines.at(-1)?.speaker === 'me' ? lastResponse : undefined, () => {
      if (dialogue.id === 'trip-d15' && !session.practice) {
        this.meal = effects.has('bowls') ? (effects.has('coffee') ? 'both' : 'bowls')
          : effects.has('coffee') ? 'coffee' : '';
      }
    });
  }
  // ───────── my turn ─────────

  private myTurn(answer: Item, options: () => Item[], alternative?: Item): Promise<TurnResult> {
    return new Promise((resolve) => {
      if (this.micBroken) this.choose(answer, options(), resolve, alternative);
      else this.speakPanel(answer, options, resolve, alternative);
    });
  }

  /** Say it out loud: the meaning (and 한글 발음) is shown, the mic checks it. */
  private speakPanel(answer: Item, options: () => Item[], resolve: (r: TurnResult) => void, alternative?: Item) {
    let tries = 0;
    let listening = false;
    const settings = progress.settings;

    const head = el('div', 'dlg-row');
    const chooseLink = el('button', 'link-button', '보기에서 고르기') as HTMLButtonElement;
    chooseLink.addEventListener('click', () => {
      stopListening();
      this.choose(answer, options(), resolve, alternative);
    });
    head.append(el('div', 'turn-chip', '🎤 내 차례'), chooseLink);

    const card = el('div', 'say-card');
    card.dataset.expect = answer.text;
    card.append(el('div', 'say-label', '이렇게 말해 보세요'), el('div', 'say-ko', `“${answer.ko}”`));
    const pron = answer.blocks ? blocksView(answer, true) : pronBlock(answer);
    pron.classList.add('say-pron');
    const listenBtn = el('button', 'chip-button', '🔊 듣기') as HTMLButtonElement;
    listenBtn.addEventListener('click', () => void speak(answer.tts));
    const slowBtn = el('button', 'chip-button', '🐢 천천히') as HTMLButtonElement;
    slowBtn.addEventListener('click', () => void speak(answer.tts, { slow: true }));
    const tools = el('div', 'say-tools');
    if (settings.showPron) {
      card.append(pron);
      tools.append(listenBtn, slowBtn);
    } else {
      // challenge: only the meaning (English: and the sentence's skeleton, 누가·한다·무엇을)
      const skeleton = answer.blocks ? blocksView(answer, false) : null;
      if (skeleton) {
        skeleton.classList.add('say-pron');
        card.append(skeleton);
      }
      const reveal = el('button', 'chip-button', answer.blocks ? '💡 문장 보기' : '💡 발음 보기') as HTMLButtonElement;
      reveal.addEventListener('click', () => {
        reveal.replaceWith(listenBtn, slowBtn);
        if (skeleton) skeleton.replaceWith(pron);
        else tools.before(pron);
      });
      tools.append(reveal);
    }
    if (alternative) {
      const swap = el('button', 'chip-button other-reply', '또는 “' + alternative.ko + '”');
      swap.addEventListener('click', () => {
        stopListening();
        stopSpeaking();
        this.speakPanel(alternative, () => [alternative, answer], resolve, answer);
      });
      tools.append(swap);
    }
    card.append(tools);

    const mic = el('button', 'mic-button', '🎤') as HTMLButtonElement;
    mic.setAttribute('aria-label', '마이크 켜고 말하기');
    const status = el('div', 'mic-status', `마이크를 누르고 ${langName()}로 말해 보세요`);
    const micRow = el('div', 'mic-row');
    micRow.append(mic, status);

    const finishMissed = () => {
      this.keyAction = null;
      this.showFeedback(false, answer, () => resolve({ how: 'missed', reply: answer }), '이렇게 말하면 돼요');
    };

    const go = async (auto: boolean) => {
      if (listening || this.closed || !card.isConnected || mic.disabled) return;
      listening = true;
      stopSpeaking();
      this.speaker.motion?.('listen');
      mic.classList.add('on');
      mic.textContent = '〰️';
      status.className = 'mic-status';
      status.textContent = '듣고 있어요… 말해 보세요';
      const heard = await listenOnce(
        (partial) => (status.textContent = `듣고 있어요… ${partial}`),
        () => (status.textContent = '확인하고 있어요…'),
      );
      listening = false;
      mic.classList.remove('on');
      mic.textContent = '🎤';
      if (this.closed || !card.isConnected) return;
      if (heard.error === 'denied') {
        if (auto && !this.micWorked) {
          // the browser wants a tap first: just wait for one
          status.textContent = `마이크를 누르고 ${langName()}로 말해 보세요`;
          return;
        }
        this.micBroken = true;
        status.className = 'mic-status bad';
        status.textContent = '마이크를 쓸 수 없어요. 브라우저에서 마이크를 허용하면 말하기로 할 수 있어요. 지금은 보기에서 골라요.';
        chooseLink.classList.add('pulse');
        return;
      }
      if (heard.error && !heard.texts.length) {
        status.className = 'mic-status bad';
        status.textContent = heard.error === 'network' ? '음성 인식 서버에 연결하지 못했어요. 다시 눌러 보거나 보기에서 골라요.' : '음성 인식이 잘 안 됐어요. 다시 눌러 보세요.';
        return;
      }
      this.micWorked = true;
      const reply = spokenReply(answer, alternative, heard.texts);
      if (reply) {
        status.className = 'mic-status good';
        status.textContent = `잘했어요! 🎉 “${heard.texts[0]}”`;
        this.keyAction = null;
        mic.disabled = true;
        await pause(600);
        if (!card.isConnected || this.closed) return;
        resolve({ how: 'spoken', heard: heard.texts[0], reply });
        return;
      }
      // A request to repeat is part of the conversation, not a failed answer.
      const repeat = /もう一度|もういちど|ゆっくり|say that again|repeat that|more slowly/i;
      if (this.lastLine && repeat.test(heard.texts[0] ?? '')) {
        status.textContent = '천천히 다시 듣는 중…';
        mic.disabled = true;
        await this.speakOther(this.lastLine.tts, true);
        if (this.closed || !card.isConnected) return;
        this.speaker.motion?.('listen');
        mic.disabled = false;
        status.textContent = '이어서 말해 보세요';
        if (settings.autoMic) setTimeout(() => void go(true), 350);
        return;
      }
      tries++;
      status.className = 'mic-status bad';
      status.textContent = heard.texts.length
        ? `들린 말: “${heard.texts[0]}” — 조금 달라요. 🔊로 듣고 다시 말해 보세요 (${tries}/${MAX_TRIES})`
        : `잘 안 들렸어요. 조금 더 크게 말해 보세요 (${tries}/${MAX_TRIES})`;
      if (tries >= 2) chooseLink.classList.add('pulse');
      if (tries >= MAX_TRIES) finishMissed();
    };
    mic.addEventListener('click', () => void go(false));
    this.keyAction = () => void go(false);

    const skip = el('button', 'link-button muted', '이번엔 넘어가기') as HTMLButtonElement;
    skip.addEventListener('click', () => {
      stopListening();
      finishMissed();
    });

    this.panel.replaceChildren(head, card, micRow, skip);
    this.panel.scrollTop = 0;
    if (!canListen()) status.textContent = whyNoMic() ?? status.textContent;
    if (settings.autoMic && this.micWorked) setTimeout(() => void go(true), 350);
  }

  /** Pick what to say from four options (Mylingo's dialogue question). */
  private choose(answer: Item, options: Item[], resolve: (r: TurnResult) => void, alternative?: Item) {
    let selected: Item | null = null;
    const head = el('div', 'dlg-row');
    const hint = el('button', 'link-button', '힌트 (뜻 보기)') as HTMLButtonElement;
    const hintText = el('div', 'dlg-hint hidden', `“${answer.ko}”`);
    if (alternative) {
      hintText.textContent = answer.ko + ' / ' + alternative.ko;
      hintText.classList.remove('hidden');
      hint.textContent = '두 답변 모두 가능 · 뜻 보기/숨기기';
    }
    hint.addEventListener('click', () => hintText.classList.toggle('hidden'));
    head.append(el('div', 'turn-chip', '👆 내 차례 · 뭐라고 할까요?'), hint);
    const list = el('div', 'options');
    list.dataset.expect = answer.text;
    const check = el('button', 'primary', '확인') as HTMLButtonElement;
    check.disabled = true;
    for (const option of options) {
      const card = el('button', 'option') as HTMLButtonElement;
      card.append(pronBlock(option));
      card.addEventListener('click', () => {
        selected = option;
        list.querySelectorAll('.option').forEach((c) => c.classList.toggle('selected', c === card));
        check.disabled = false;
        void speak(option.tts);
      });
      list.append(card);
    }
    const submit = () => {
      if (!selected) return;
      const correct = selected.id === answer.id || selected.id === alternative?.id;
      const reply = correct ? selected : answer;
      this.showFeedback(correct, reply, () => resolve({ how: 'chosen', correct, reply }));
    };
    check.addEventListener('click', submit);
    this.keyAction = submit;
    const parts: HTMLElement[] = [head];
    if (this.micBroken) parts.push(el('div', 'dlg-note', whyNoMic() ?? '마이크를 쓸 수 없어서 보기에서 골라요.'));
    this.panel.replaceChildren(...parts, hintText, list, check);
  }

  private showFeedback(correct: boolean, answer: Item, onContinue: () => void, title?: string) {
    const box = el('div', `feedback ${correct ? 'good' : 'bad'}`);
    box.append(el('div', 'feedback-title', title ?? (correct ? '정답이에요!' : '정답은')), pronBlock(answer));
    box.append(el('div', 'feedback-ko', answer.ko));
    const next = el('button', `primary ${correct ? 'good' : 'bad'}`, '계속') as HTMLButtonElement;
    const go = () => {
      this.keyAction = null;
      this.panel.replaceChildren();
      onContinue();
    };
    next.addEventListener('click', go);
    this.keyAction = go;
    box.append(next);
    this.panel.replaceChildren(box);
    if (!correct) void speak(answer.tts);
  }

  private showSummary(accuracy: number, spoken: number, turns: number, last: Item | undefined, commit: () => void) {
    const box = el('div', 'summary');
    box.append(
      el('div', 'summary-title', '대화를 끝냈어요! 🎉'),
      el('div', 'summary-score', `정확도 ${accuracy}%`),
      el('div', 'summary-sub', `내 차례 ${turns}번 중 ${spoken}번을 직접 말했어요`),
    );
    const back = el('button', 'primary', '계속 여행하기') as HTMLButtonElement;
    if (last) {
      const result = el('button', 'scene-result');
      result.append(pronBlock(last), el('div','bubble-ko',last.ko));
      result.title = '마지막 대사 다시 듣기';
      result.addEventListener('click', async () => {
        const session = this.speaker;
        await this.speakOther(last.tts);
        if (!this.closed && session === this.speaker) session.motion?.('listen');
      });
      box.prepend(result);
    }
    const go = () => { commit(); this.close(true, accuracy); };
    back.addEventListener('click', go);
    this.keyAction = go;
    box.append(back);
    this.panel.replaceChildren(box);
  }

  private addBubble(item: Item, me: boolean, heard?: string) {
    if (!me) this.lastLine = item;
    const row = el('div', `bubble-row ${me ? 'me' : 'other'}`);
    const bubble = el('button', 'bubble') as HTMLButtonElement;
    bubble.title = '다시 듣기';
    bubble.append(pronBlock(item), el('div', 'bubble-ko', item.ko));
    if (heard) {
      const h = el('div', 'bubble-heard', `🎤 ${heard}`);
      h.lang = lang();
      bubble.append(h);
    }
    bubble.addEventListener('click', async () => {
      if (me) return speak(item.tts);
      const speaker = this.speaker;
      await this.speakOther(item.tts);
      if (!this.closed && this.speaker === speaker) speaker.motion?.('listen');
    });
    if (!me) row.append(el('div', 'avatar', '🙂'));
    row.append(bubble);
    this.log.querySelector('.current')?.classList.remove('current');
    row.classList.add('current');
    this.log.append(row);
    this.log.scrollTop = this.log.scrollHeight;
  }
}

/** What is said, as the learner reads it: 한글 발음 (big) with the Japanese under it when that is switched on, or the English sentence. */
function pronBlock(item: Item): HTMLElement {
  const block = el('div', 'pron-block');
  if (item.blocks) {
    const en = el('div', 'en-text', item.text);
    en.lang = 'en';
    block.append(en);
    return block;
  }
  block.append(el('div', 'pron', item.pron ?? ''));
  if (progress.settings.showJapanese) {
    const ja = el('div', 'ja', item.text);
    ja.lang = 'ja';
    block.append(ja);
  }
  return block;
}

/** Mylingo's names for the parts of an English sentence. */
const ROLE: Record<string, string> = { S: '누가', V: '한다', SV: '누가+한다', O: '무엇을', C: '어떤', P: '어디서', T: '언제', A: '묻기', J: '잇기', X: '' };

/** An English sentence as its blocks, each with its role under it; empty blocks (only the roles) when [filled] is false. */
function blocksView(item: Item, filled: boolean): HTMLElement {
  const row = el('div', 'blocks');
  row.lang = 'en';
  (item.blocks ?? []).forEach((text, i) => {
    const block = el('div', `block ${filled ? '' : 'empty'}`);
    block.append(el('div', 'block-text', filled ? text : '·'), el('div', 'block-role', ROLE[item.roles?.[i] ?? 'X'] || '·'));
    row.append(block);
  });
  return row;
}

function el(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
