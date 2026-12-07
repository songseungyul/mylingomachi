import './style.css';
import { loadCourse } from './content';
import { DialogueWindow } from './dialogue';
import { canListen, listenOnce, whyNoMic } from './listen';
import { progress } from './progress';
import { pause } from './speech';
import { type Chapter, type NpcDef, family, me, trip } from './trip';
import { World } from './world/world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const show = (id: string, on: boolean) => $(id).classList.toggle('hidden', !on);

async function start() {
  const course = await loadCourse('ja');
  const missing = trip.flatMap((c) => c.npcs.flatMap((n) => n.dialogues)).filter((id) => !course.dialogueById.has(id));
  if (missing.length) console.error('dialogues not found (run npm run sync-content):', missing.join(', '));

  const dialogue = new DialogueWindow(course);
  let index = -1;
  let chapter: Chapter = trip[0];
  let near: string | null = null;
  let atExit = false;
  let busy = false;

  const npcById = (id: string) => chapter.npcs.find((n) => n.id === id)!;
  const doneCount = (n: NpcDef) => n.dialogues.filter((d) => progress.isDone(d)).length;
  const npcDone = (n: NpcDef) => doneCount(n) === n.dialogues.length;
  const chapterDone = (c: Chapter) => c.npcs.reduce((s, n) => s + doneCount(n), 0);
  const canLeave = (c: Chapter) => (c.toLeave === 'required' ? c.npcs.filter((n) => n.required).every(npcDone) : chapterDone(c) >= c.toLeave);
  const titleOf = (id: string) => course.dialogueById.get(id)?.dialogue.title ?? id;

  const world = new World($('game'), {
    onNear(id) {
      near = id;
      updateButtons();
    },
    onTalk(id) {
      void talkTo(id);
    },
    onExitZone(inside) {
      atExit = inside;
      updateButtons();
      if (inside && !canLeave(chapter)) toast(leaveHint());
    },
    onExit() {
      void leave();
    },
  });

  // ───────── HUD ─────────

  function leaveHint(): string {
    if (chapter.toLeave === 'required') {
      const left = chapter.npcs.filter((n) => n.required && !npcDone(n)).map((n) => n.name);
      return `먼저 ${left.join(', ')}와(과) 이야기해요`;
    }
    return `대화를 ${chapter.toLeave - chapterDone(chapter)}개 더 하면 여행을 마칠 수 있어요`;
  }

  function updateButtons() {
    const talk = $<HTMLButtonElement>('talk-button');
    const exit = $<HTMLButtonElement>('exit-button');
    const hide = busy || dialogue.isOpen;
    show('talk-button', !hide && !!near);
    if (near) talk.textContent = `💬 ${npcById(near).name}에게 말 걸기`;
    show('exit-button', !hide && atExit);
    exit.textContent = `${chapter.exit.icon} ${chapter.exit.label}`;
    exit.disabled = !canLeave(chapter);
  }

  function refresh() {
    let count = 0;
    let total = 0;
    const list = $('quest-list');
    list.replaceChildren();
    for (const n of chapter.npcs) {
      const done = npcDone(n);
      const state = done ? 'done' : n.required || chapter.toLeave !== 'required' ? 'next' : 'todo';
      const badge = n.dialogues.length > 1 ? `${doneCount(n)}/${n.dialogues.length}` : '';
      world.setNpcTag(n.id, n.name, state, badge);
      for (const d of n.dialogues) {
        const li = document.createElement('li');
        const ok = progress.isDone(d);
        li.className = ok ? 'done' : '';
        li.textContent = `${ok ? '✓' : n.required ? '●' : '○'} ${n.name} · ${titleOf(d)}`;
        li.title = '눌러서 이 사람에게 가기';
        li.addEventListener('click', () => {
          if (!busy) world.goTo(n.id);
        });
        list.append(li);
        total++;
        if (ok) count++;
      }
    }
    const out = document.createElement('li');
    const open = canLeave(chapter);
    out.className = `exit-item ${open ? 'open' : ''}`;
    out.textContent = `${open ? '➡️' : '🔒'} ${chapter.exit.label}`;
    out.title = open ? '눌러서 출구로 가기' : leaveHint();
    out.addEventListener('click', () => {
      if (busy) return;
      if (canLeave(chapter)) world.goToExit();
      else toast(leaveHint());
    });
    list.append(out);
    $('quest-count').textContent = chapter.toLeave === 'required' ? `할 일 ${count}/${total}` : `대화 ${count}/${total} · 목표 ${chapter.toLeave}개`;
    world.setExit(open, `${chapter.exit.icon} ${chapter.exit.label}`);
    updateButtons();
  }

  let toastTimer = 0;
  function toast(text: string) {
    const t = $('toast');
    t.textContent = text;
    show('toast', true);
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => show('toast', false), 2600);
  }

  function route(list: HTMLElement, current: number) {
    list.replaceChildren();
    trip.forEach((c, i) => {
      const li = document.createElement('li');
      li.className = i < current ? 'past' : i === current ? 'now' : '';
      const ja = document.createElement('span');
      ja.className = 'route-ja';
      ja.lang = 'ja';
      ja.textContent = c.short?.ja ?? c.ja;
      const ko = document.createElement('span');
      ko.className = 'route-ko';
      ko.textContent = c.short?.ko ?? c.ko;
      li.append(ja, ko);
      list.append(li);
    });
  }

  // ───────── moving through the trip ─────────

  async function enter(i: number, travel: boolean, via = '') {
    busy = true;
    updateButtons();
    world.pause(true);
    const next = trip[i];
    $('travel-day').textContent = next.day;
    $('travel-ja').textContent = next.ja;
    $('travel-ja').classList.toggle('long', next.ja.length > 7);
    $('travel-ko').textContent = `${next.ko} · ${next.pron}`;
    $('travel-text').textContent = via ? `${via}… ${next.arrive}` : next.arrive;
    route($('travel-route'), i);
    const card = $('travel');
    show('travel', true);
    card.classList.remove('out');
    await pause(travel ? 400 : 50);
    index = i;
    chapter = next;
    progress.goTo(i);
    world.load(chapter.build(), chapter.npcs, chapter.party ?? family, me);
    $('place-day').textContent = chapter.day;
    $('place-ja').textContent = chapter.ja;
    $('place-ja').classList.toggle('long', chapter.ja.length > 7);
    $('place-ko').textContent = `${chapter.ko} · ${chapter.pron}`;
    near = null;
    atExit = false;
    refresh();
    await pause(2200);
    card.classList.add('out');
    await pause(450);
    show('travel', false);
    show('hud-top', true);
    show('hint', true);
    busy = false;
    world.pause(false);
    updateButtons();
  }

  async function leave() {
    if (busy || dialogue.isOpen) return;
    if (!canLeave(chapter)) {
      toast(leaveHint());
      return;
    }
    if (index === trip.length - 1) {
      showEnding();
      return;
    }
    await enter(index + 1, true, chapter.exit.travel);
  }

  async function talkTo(id: string) {
    if (busy || dialogue.isOpen) return;
    const n = npcById(id);
    const next = n.dialogues.find((d) => !progress.isDone(d)) ?? n.dialogues[0];
    busy = true;
    world.focus(id);
    show('hint', false);
    updateButtons();
    const result = await dialogue.open(next, { name: n.name, pitch: n.pitch });
    if (result.completed) {
      const wasOpen = canLeave(chapter);
      progress.finish(next, result.accuracy);
      if (!wasOpen && canLeave(chapter)) toast(`🎉 이제 “${chapter.exit.label}”로 갈 수 있어요`);
    }
    world.focus(null);
    busy = false;
    show('hint', true);
    refresh();
  }

  function showEnding() {
    const all = trip.flatMap((c) => c.npcs.flatMap((n) => n.dialogues));
    const done = all.filter((d) => progress.isDone(d));
    const avg = done.length ? Math.round(done.reduce((s, d) => s + (progress.best(d) ?? 0), 0) / done.length) : 0;
    $('ending-stats').textContent = `대화 ${done.length}개를 끝냈어요 · 평균 정확도 ${avg}%. 다음엔 발음을 가리고(설정 › 도전 모드) 다시 해 보세요!`;
    world.pause(true);
    show('ending', true);
  }

  // ───────── title, settings, ending ─────────

  route($('route'), progress.started ? progress.chapter : -1);
  $('start-button').textContent = progress.started ? `이어서 여행하기 (${trip[progress.chapter].ko})` : '여행 시작';
  $('start-button').addEventListener('click', () => {
    show('title', false);
    void enter(progress.chapter, true);
  });
  $('mic-test').addEventListener('click', async () => {
    const out = $('mic-test-result');
    if (!canListen()) {
      out.textContent = whyNoMic() ?? '';
      out.className = 'mic-test-result bad';
      return;
    }
    out.className = 'mic-test-result';
    out.textContent = '듣고 있어요… “こんにちは”(콘니치와)라고 말해 보세요';
    const heard = await listenOnce(
      (p) => (out.textContent = `듣고 있어요… ${p}`),
      () => undefined,
    );
    if (heard.error === 'denied') {
      out.className = 'mic-test-result bad';
      out.textContent = '마이크가 막혀 있어요. 주소창 옆 🔒(또는 🎤)에서 마이크를 허용해 주세요.';
    } else if (heard.texts.length) {
      out.className = 'mic-test-result good';
      out.textContent = `잘 들려요! 🎉 들린 말: “${heard.texts[0]}”`;
      dialogue.markMicWorked();
    } else {
      out.className = 'mic-test-result bad';
      out.textContent = heard.error ? `음성 인식이 안 됐어요 (${heard.error}). 다시 눌러 보세요.` : '아무 말도 안 들렸어요. 다시 눌러 보세요.';
    }
  });

  const settings: [string, 'showPron' | 'showJapanese' | 'autoMic'][] = [
    ['set-pron', 'showPron'],
    ['set-ja', 'showJapanese'],
    ['set-mic', 'autoMic'],
  ];
  for (const [id, key] of settings) {
    const box = $<HTMLInputElement>(id);
    box.checked = progress.settings[key];
    box.addEventListener('change', () => progress.set(key, box.checked));
  }
  $('settings-button').addEventListener('click', () => {
    const list = $('jump-list');
    list.replaceChildren();
    trip.forEach((c, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'jump';
      b.disabled = i > progress.reached;
      b.textContent = `${c.ja} · ${c.ko}${i > progress.reached ? ' 🔒' : ''}`;
      b.addEventListener('click', () => {
        show('settings', false);
        void enter(i, true);
      });
      li.append(b);
      list.append(li);
    });
    world.pause(true);
    show('settings', true);
  });
  $('settings-close').addEventListener('click', () => {
    show('settings', false);
    world.pause(dialogue.isOpen || busy);
    refresh();
  });
  $('reset-button').addEventListener('click', () => {
    if (!confirm('지금까지 한 대화 기록을 지우고 공항부터 다시 시작할까요?')) return;
    progress.reset();
    show('settings', false);
    void enter(0, true);
  });
  $('ending-stay').addEventListener('click', () => {
    show('ending', false);
    world.pause(false);
  });
  $('ending-again').addEventListener('click', () => {
    progress.reset();
    show('ending', false);
    void enter(0, true);
  });
  $('talk-button').addEventListener('click', () => near && void talkTo(near));
  $('exit-button').addEventListener('click', () => void leave());

  // for browser checks and quick testing: ?chapter=2 opens that place directly
  const jump = new URLSearchParams(location.search).get('chapter');
  (window as unknown as Record<string, unknown>).__machi = {
    npcScreen: (id: string) => world.npcScreen(id),
    exitScreen: () => world.exitScreen(),
    chapter: () => index,
  };
  $('loading').remove();
  if (jump !== null && trip[Number(jump)]) {
    await enter(Number(jump), false);
  } else {
    show('title', true);
  }
}

start().catch((e: unknown) => {
  console.error(e);
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = '여행을 불러오지 못했어요. 새로고침해 주세요.';
});
