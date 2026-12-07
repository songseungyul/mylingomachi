// Conversation window shown over the town (HTML, so Korean and Japanese text
// render sharply and buttons are easy to tap). Same flow as Mylingo's
// dialogue screen: the other person speaks (voice + 한글 발음 + 뜻), and on
// "my" turns the learner picks what to say from four options.
import { type Course, type Dialogue, type Item, distractors, jaDisplay } from './content';
import { progress } from './progress';
import { speak, stopSpeaking } from './speech';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export interface DialogueResult {
  completed: boolean;
  accuracy: number;
}

export class DialogueWindow {
  private readonly root = $('dialogue');
  private readonly log = $('dlg-log');
  private readonly panel = $('dlg-panel');
  private closed = false;
  private resolve: ((r: DialogueResult) => void) | null = null;

  constructor(private readonly course: Course) {
    $('dlg-close').addEventListener('click', () => this.close(false, 0));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.root.classList.contains('hidden')) this.close(false, 0);
    });
  }

  /** Plays [dialogueId] with [speakerName]; resolves when the window closes. */
  open(dialogueId: string, speakerName: string): Promise<DialogueResult> {
    const found = this.course.dialogueById.get(dialogueId);
    if (!found) throw new Error(`unknown dialogue ${dialogueId}`);
    const { unit, dialogue } = found;
    this.closed = false;
    $('dlg-title').textContent = `${speakerName} · ${dialogue.title}`;
    $('dlg-situation').textContent = dialogue.situation;
    this.log.replaceChildren();
    this.panel.replaceChildren();
    this.root.classList.remove('hidden');
    const done = new Promise<DialogueResult>((r) => (this.resolve = r));
    void this.run(dialogue, unit.items);
    return done;
  }

  private close(completed: boolean, accuracy: number) {
    if (this.closed) return;
    this.closed = true;
    stopSpeaking();
    this.root.classList.add('hidden');
    this.resolve?.({ completed, accuracy });
    this.resolve = null;
  }

  private async run(dialogue: Dialogue, unitItems: Item[]) {
    let attempts = 0;
    let wrong = 0;
    for (let i = 0; i < dialogue.lines.length && !this.closed; i++) {
      const line = dialogue.lines[i];
      const item = this.course.lineItem(dialogue, i);
      if (line.speaker === 'other') {
        this.addBubble(item, false);
        await speak(item.tts);
        await pause(350);
        continue;
      }
      const options = shuffle([item, ...distractors(this.course, item, 3, unitItems, line.avoid ?? [])]);
      const correct = await this.ask(item, options);
      if (this.closed) return;
      attempts++;
      if (!correct) wrong++;
      this.addBubble(item, true);
      await speak(item.tts);
      await pause(350);
    }
    if (this.closed) return;
    const accuracy = attempts === 0 ? 100 : Math.round((100 * (attempts - wrong)) / attempts);
    this.showSummary(accuracy);
  }

  /** My turn: pick one of [options]; shows right/wrong; resolves on "계속". */
  private ask(answer: Item, options: Item[]): Promise<boolean> {
    return new Promise((resolve) => {
      let selected: Item | null = null;
      const prompt = el('div', 'dlg-prompt', '내 차례예요. 뭐라고 할까요?');
      const hint = el('button', 'link-button', '힌트 (뜻 보기)') as HTMLButtonElement;
      const hintText = el('div', 'dlg-hint hidden', `“${answer.ko}”`);
      hint.addEventListener('click', () => hintText.classList.toggle('hidden'));
      const list = el('div', 'options');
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
      check.addEventListener('click', () => {
        if (!selected) return;
        const correct = selected.id === answer.id;
        this.showFeedback(correct, answer, () => resolve(correct));
      });
      const head = el('div', 'dlg-row');
      head.append(prompt, hint);
      this.panel.replaceChildren(head, hintText, list, check);
    });
  }

  private showFeedback(correct: boolean, answer: Item, onContinue: () => void) {
    const box = el('div', `feedback ${correct ? 'good' : 'bad'}`);
    box.append(el('div', 'feedback-title', correct ? '정답이에요!' : '정답은'), pronBlock(answer));
    box.append(el('div', 'feedback-ko', answer.ko));
    const next = el('button', `primary ${correct ? 'good' : 'bad'}`, '계속') as HTMLButtonElement;
    next.addEventListener('click', () => {
      this.panel.replaceChildren();
      onContinue();
    });
    box.append(next);
    this.panel.replaceChildren(box);
    next.focus();
  }

  private showSummary(accuracy: number) {
    const box = el('div', 'summary');
    box.append(el('div', 'summary-title', '대화를 끝냈어요! 🎉'), el('div', 'summary-score', `정확도 ${accuracy}%`));
    const back = el('button', 'primary', '거리로 돌아가기') as HTMLButtonElement;
    back.addEventListener('click', () => this.close(true, accuracy));
    box.append(back);
    this.panel.replaceChildren(box);
    back.focus();
  }

  private addBubble(item: Item, me: boolean) {
    const row = el('div', `bubble-row ${me ? 'me' : 'other'}`);
    const bubble = el('button', 'bubble') as HTMLButtonElement;
    bubble.title = '다시 듣기';
    bubble.append(pronBlock(item), el('div', 'bubble-ko', item.ko));
    bubble.addEventListener('click', () => void speak(item.tts));
    if (!me) row.append(el('div', 'avatar', '🙂'));
    row.append(bubble);
    this.log.append(row);
    this.log.scrollTop = this.log.scrollHeight;
  }
}

/** 한글 발음 (big) with the Japanese text under it when that is switched on. */
function pronBlock(item: Item): HTMLElement {
  const block = el('div', 'pron-block');
  block.append(el('div', 'pron', item.pron));
  if (progress.showJapanese) {
    const ja = el('div', 'ja', jaDisplay(item));
    ja.lang = 'ja';
    block.append(ja);
  }
  return block;
}

function el(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
