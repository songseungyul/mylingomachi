import './style.css';
import { prepareWalk } from './world/japan';
import { encounter } from './japanView';
import { type Course, loadCourse } from './content';
import { DialogueWindow } from './dialogue';
import { type Lang, setLang } from './lang';
import { watchMicrophone, canListen, listenOnce, whyNoMic } from './listen';
import { progress } from './progress';
import { pause } from './speech';
import { type Chapter, type NpcDef, type Trip, tripById, trips } from './trip';
import { Ambience } from './world/ambience';
import { World, castId } from './world/world';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const show = (id: string, on: boolean) => $(id).classList.toggle('hidden', !on);

const courses = new Map<Lang, Promise<Course>>();
const courseFor = (lang: Lang) => {
  if (!courses.has(lang)) courses.set(lang, loadCourse(lang));
  return courses.get(lang)!;
};

/** A place name in the trip's language, sized down when it is long. */
function placeName(node: HTMLElement, text: string, lang: Lang) {
  node.textContent = text;
  node.lang = lang;
  node.classList.toggle('long', text.length > (lang === 'ja' ? 7 : 16));
}

/** Where a conversation is played: the first trip, place and person that have it. */
function findDialogue(pool: Trip[], dialogue: string) {
  for (const trip of pool) {
    for (const [chapter, c] of trip.chapters.entries()) {
      const npc = c.npcs.find((n) => n.dialogues.includes(dialogue));
      if (npc) return { trip, chapter, npc: npc.id, dialogue };
    }
  }
  return null;
}

async function start() {
  const params = new URLSearchParams(location.search);
  let trip: Trip = tripById(params.get('trip') ?? progress.lastTrip);
  // ?trip=life4&dialogue=ja-u60-d1 (from the Mylingo app): open the place where
  // that conversation is and walk to the person who has it
  const wanted = params.get('dialogue');
  const target = wanted ? findDialogue(params.get('trip') ? [trip] : trips, wanted) : null;
  if (target) trip = target.trip;
  const immersive = () => trip.id === 'night' && !target && params.get('practice') !== '1';
  const visitId = 'tenjin-meal';
  let focusDialogue = target ? wanted : null;
  let course: Course = await courseFor(trip.lang);
  const dialogue = new DialogueWindow(course);
  let index = -1;
  let chapter: Chapter = trip.chapters[0];
  let near: string | null = null;
  let atExit = false;
  let busy = false;
  const walkingCourse = () => trip.id !== 'night';
  let greetedThisVisit = false;
  let doorLabel = '';

  const ambience = new Ambience($('ambience'),$('dlg-sound'));
  watchMicrophone(active=>ambience.microphone(active));
  function syncSound() {
    const talking=busy && $('travel').classList.contains('hidden');
    ambience.play((talking || (!busy && !$('hud-top').classList.contains('hidden')))
      && $('settings').classList.contains('hidden') && $('ending').classList.contains('hidden'), talking);
  }
  document.addEventListener('visibilitychange', syncSound);

  const npcById = (id: string) => chapter.npcs.find((n) => n.id === id)!;
  const doneCount = (n: NpcDef) => n.dialogues.filter((d) => progress.isDone(d)).length;
  const npcDone = (n: NpcDef) => doneCount(n) === n.dialogues.length;
  const chapterDone = (c: Chapter) => c.npcs.reduce((s, n) => s + doneCount(n), 0);
  const canLeave = (c: Chapter) => (c.toLeave === 'required' ? c.npcs.filter((n) => n.required).every(npcDone) : chapterDone(c) >= c.toLeave);
  const titleOf = (id: string) => id === visitId ? '자리 안내부터 주문과 계산까지' : course.dialogueById.get(id)?.dialogue.title ?? id;

  const world = new World($('game'), {
    onSlide: (opening, shop) => ambience.slide(opening, shop),
    onDoor(label, moving) {
      doorLabel = label;
      if (moving) show('toast', false);
      const button = $<HTMLButtonElement>('door-button');
      button.textContent = label;
      button.disabled = moving;
      updateButtons();
    },
    onView: (x, z, yaw) => ambience.position(x, z, yaw),
    onNear(id) {
      near = id;
      updateButtons();
      if (id && immersive() && !busy && !greetedThisVisit) void talkTo(id);
    },
    onApproach(id) {
      if (busy || greetedThisVisit || focusDialogue || !walkingCourse()) return;
      const n = npcById(id);
      const first = n.dialogues.find(d => !progress.isDone(d));
      if (!n.phone && first && course.dialogueById.get(first)?.dialogue.lines[0]?.speaker === 'other') {
        void talkTo(id);
      }
    },
    onTalk(id) {
      void talkTo(id);
    },
    onExitZone(inside) {
      atExit = inside;
      updateButtons();
      if (inside && !canLeave(chapter) && !walkingCourse()) toast(leaveHint());
    },
    onExit() {
      void leave();
    },
  });

  // ───────── picking a trip ─────────

  async function useTrip(next: Trip) {
    trip = next;
    progress.useTrip(trip.id);
    setLang(trip.lang);
    course = await courseFor(trip.lang);
    dialogue.setCourse(course);
    const missing = trip.chapters.flatMap((c) => c.npcs.flatMap((n) => n.dialogues)).filter((id) => !course.dialogueById.has(id));
    if (missing.length) console.error('dialogues not found (run npm run sync-content):', missing.join(', '));
    document.title = `Mylingo Machi · ${trip.title}`;
    renderTitle();
    renderSettingsLabels();
  }

  function renderTitle() {
    const picker = $('trip-picker');
    picker.replaceChildren();
    for (const t of trips) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `trip-option ${t.id === trip.id ? 'on' : ''}`;
      b.dataset.trip = t.id;
      b.setAttribute('aria-pressed', String(t.id === trip.id));
      b.innerHTML = `<span class="trip-flag">${t.flag}</span><span class="trip-name">${t.title}</span><span class="trip-lang">${t.langLabel}</span>`;
      b.addEventListener('click', () => {
        if (t.id !== trip.id) void useTrip(t);
      });
      picker.append(b);
    }
    $('title-main').textContent = trip.title;
    $('title-sub').innerHTML = trip.sub;
    route($('route'), progress.started ? progress.chapter : -1);
    $('start-button').textContent = progress.started ? `이어서 여행하기 (${trip.chapters[progress.chapter].ko})` : '여행 시작';
    const result = $('mic-test-result');
    result.className = 'mic-test-result';
    result.textContent = '말하기는 마이크로 해요. 먼저 한 번 확인해 두면 대화 중에 마이크가 저절로 켜져요.';
    $('ending-kicker').textContent = trip.ending.kicker;
    $('ending-title').textContent = trip.ending.title;
    $('ending-stay').textContent = trip.ending.stay;
  }

  function renderSettingsLabels() {
    const ja = trip.lang === 'ja';
    $('set-pron-title').textContent = ja ? '한글 발음 바로 보이기' : '영어 문장 바로 보이기';
    $('set-pron-help').textContent = ja
      ? '끄면 내 차례에 뜻만 보이고, 발음은 💡를 눌러야 보여요 (도전 모드)'
      : '끄면 내 차례에 뜻과 문장 뼈대(누가·한다·무엇을)만 보이고, 문장은 💡를 눌러야 보여요 (도전 모드)';
    show('set-ja-row', ja);
  }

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
    show('door-button', !hide && !!doorLabel);
    show('talk-button', !hide && !!near && !doorLabel);
    if (near) talk.textContent = `💬 ${npcById(near).name}에게 말 걸기`;
    show('exit-button', !hide && atExit && (!walkingCourse() || canLeave(chapter)));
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
        li.className = `${ok ? 'done' : ''} ${d === focusDialogue ? 'target' : ''}`.trim();
        li.textContent = `${ok ? '✓' : n.required ? '●' : '○'} ${n.name} · ${titleOf(d)}`;
        li.title = '눌러서 이 사람에게 가기';
        li.addEventListener('click', () => {
          if (!busy) {
            if (walkingCourse()) focusDialogue = d;
            $('quests').removeAttribute('open');
            world.goTo(n.id);
          }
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
      if (canLeave(chapter)) {
        $('quests').removeAttribute('open');
        world.goToExit();
      } else toast(leaveHint());
    });
    list.append(out);
    const aim = focusDialogue && chapter.npcs.find((n) => n.dialogues.includes(focusDialogue!));
    $('hint').classList.toggle('targeting', !!aim);
    if (aim) $('hint-target').textContent = `🎯 할 일에서 “${titleOf(focusDialogue!)}” 회화를 눌러요`;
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
    trip.chapters.forEach((c, i) => {
      const li = document.createElement('li');
      li.className = i < current ? 'past' : i === current ? 'now' : '';
      const local = document.createElement('span');
      local.className = 'route-local';
      local.lang = trip.lang;
      local.textContent = c.short?.local ?? c.local;
      const ko = document.createElement('span');
      ko.className = 'route-ko';
      ko.textContent = c.short?.ko ?? c.ko;
      li.append(local, ko);
      list.append(li);
    });
  }

  // ───────── moving through the trip ─────────

  async function enter(i: number, travel: boolean, via = '') {
    busy = true;
    ambience.play(false);
    updateButtons();
    world.pause(true);
    const next = trip.chapters[i];
    $('travel-day').textContent = next.day;
    placeName($('travel-local'), next.local, trip.lang);
    $('travel-ko').textContent = [next.ko, next.pron].filter(Boolean).join(' · ');
    $('travel-text').textContent = via ? `${via}… ${next.arrive}` : next.arrive;
    route($('travel-route'), i);
    const card = $('travel');
    show('travel', true);
    card.classList.remove('out');
    await pause(travel ? 400 : 50);
    index = i;
    chapter = immersive() ? {
      ...next, npcs: next.npcs.map(n => ({ ...n, dialogues: [visitId] })),
    } : next;
    progress.goTo(i);
    document.body.classList.toggle('night', trip.id === 'night');
    document.body.classList.toggle('walk', walkingCourse());
    show('turn-around', true);
    greetedThisVisit = false;
    dialogue.enterPlace();
    const place = chapter.build();
    if (walkingCourse()) prepareWalk(place, chapter, !!target && !travel);
    if (trip.id === 'night' && params.get('view') === 'entrance') {
      place.start = { x: 0, z: 8.15, facing: Math.PI };
    }
    ambience.enter(chapter.local,place);
    world.load(place, chapter.npcs, chapter.party ?? trip.party, trip.me);
    $('place-day').textContent = chapter.day;
    placeName($('place-local'), chapter.local, trip.lang);
    $('place-ko').textContent = [chapter.ko, chapter.pron].filter(Boolean).join(' · ');
    near = null;
    atExit = false;
    refresh();
    const travelDelay = pause(2200);
    if (walkingCourse()) {
      await Promise.race([world.castReady, new Promise(resolve => window.setTimeout(resolve, 3500))]);
    }
    await travelDelay;
    card.classList.add('out');
    await pause(450);
    show('travel', false);
    show('hud-top', true);
    show('hint', true);
    busy = false;
    world.pause(false);
    syncSound();
    updateButtons();
  }

  async function leave() {
    if (busy || dialogue.isOpen) return;
    if (!canLeave(chapter)) {
      toast(leaveHint());
      return;
    }
    if (index === trip.chapters.length - 1) {
      showEnding();
      return;
    }
    await enter(index + 1, true, chapter.exit.travel);
  }

  async function talkTo(id: string) {
    if (busy || dialogue.isOpen) return;
    const n = npcById(id);
    const next = focusDialogue && n.dialogues.includes(focusDialogue) ? focusDialogue : (n.dialogues.find((d) => !progress.isDone(d)) ?? n.dialogues[0]);
    busy = true;
    world.focus(id);
    $('quests').removeAttribute('open');
    show('hud-top', false);
    ambience.play(true,true);
    show('hint', false);
    updateButtons();
    greetedThisVisit = true;
    if (immersive()) {
      const { visitYatai } = await import('./yatai');
      const score = await visitYatai(world);
      if (score !== null) {
        progress.finish(visitId, score);
        toast('R로 뒤돌아 문 앞에서 E를 눌러 나가세요.');
      }
    } else {
      const scene = walkingCourse() ? encounter(n, next) : null;
      const result = await dialogue.open(next, {
        name: n.name, pitch: n.pitch, actor:trip.id==='night'?undefined:castId(n),
        onLine: scene?.onLine, onEffect: scene?.onEffect,
        practice: params.get('practice') === '1' || trip.id === 'night',
        motion: (state,track) => world.portraitMotion(state,track),
      });
      scene?.close();
      if (result.completed) {
        const wasOpen = canLeave(chapter);
        progress.finish(next, result.accuracy);
        if (next === focusDialogue) focusDialogue = null;
        if (trip.id === 'night') {
          toast(canLeave(chapter) ? '할 일에서 골목을 나가거나 뒤쪽 출구로 걸어가세요.' : '식사를 마쳤어요. E를 눌러 계산해 보세요.');
        } else if (!wasOpen && canLeave(chapter)) toast(`🎉 이제 “${chapter.exit.label}”로 갈 수 있어요`);
      }
    }
    world.focus(null);
    busy = false;
    show('hud-top', true);
    syncSound();
    show('hint', true);
    refresh();
  }

  function showEnding() {
    const all = immersive() ? [visitId] : trip.chapters.flatMap((c) => c.npcs.flatMap((n) => n.dialogues));
    const done = all.filter((d) => progress.isDone(d));
    const avg = done.length ? Math.round(done.reduce((s, d) => s + (progress.best(d) ?? 0), 0) / done.length) : 0;
    const challenge = trip.lang === 'ja' ? '발음을 가리고' : '영어 문장을 가리고';
    $('ending-stats').textContent = `대화 ${done.length}개를 끝냈어요 · 평균 정확도 ${avg}%. 다음엔 ${challenge}(설정 › 도전 모드) 다시 해 보세요!`;
    if (immersive()) $('ending-stats').textContent = '자리 안내부터 주문과 계산까지 마쳤어요. 다음에는 다른 메뉴도 주문해 보세요.';
    world.pause(true);
    show('ending', true);
    syncSound();
  }

  // ───────── title, settings, ending ─────────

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
    out.textContent = `듣고 있어요… ${trip.micTest}라고 말해 보세요`;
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
    trip.chapters.forEach((c, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'jump';
      b.disabled = i > progress.reached;
      b.textContent = `${c.local} · ${c.ko}${i > progress.reached ? ' 🔒' : ''}`;
      b.lang = trip.lang;
      b.addEventListener('click', () => {
        show('settings', false);
        void enter(i, true);
      });
      li.append(b);
      list.append(li);
    });
    world.pause(true);
    show('settings', true);
    syncSound();
  });
  $('settings-close').addEventListener('click', () => {
    show('settings', false);
    world.pause(dialogue.isOpen || busy);
    syncSound();
    refresh();
  });
  $('switch-trip').addEventListener('click', () => {
    show('settings', false);
    show('hud-top', false);
    show('hint', false);
    document.body.classList.remove('night','walk');
    show('door-button', false);
    show('talk-button', false);
    show('exit-button', false);
    renderTitle();
    show('title', true);
  });
  $('reset-button').addEventListener('click', () => {
    if (!confirm(`${trip.title}의 대화 기록을 지우고 처음부터 다시 시작할까요?`)) return;
    progress.reset();
    show('settings', false);
    void enter(0, true);
  });
  $('ending-stay').addEventListener('click', () => {
    show('ending', false);
    world.pause(false);
    syncSound();
  });
  $('ending-again').addEventListener('click', () => {
    progress.reset();
    show('ending', false);
    void enter(0, true);
  });
  $('turn-around').addEventListener('click', () => {
    world.turnAround();
    $('turn-around').blur();
  });
  $('door-button').addEventListener('click', () => world.useDoor());
  $('talk-button').addEventListener('click', () => near && void talkTo(near));
  $('exit-button').addEventListener('click', () => void leave());

  // for browser checks and quick testing: ?trip=chicago&chapter=2 opens that place directly
  (window as unknown as Record<string, unknown>).__machi = {
    npcScreen: (id: string) => world.npcScreen(id),
    exitScreen: () => world.exitScreen(),
    chapter: () => index,
    trip: () => trip.id,
    /** People here with a conversation still to do, in order. */
    pending: () => chapter.npcs.filter((n) => !npcDone(n)).map((n) => n.id),
    chapters: () => trip.chapters.length,
  };
  await useTrip(trip);
  $('loading').remove();
  const jump = params.get('chapter');
  if (target) {
    await enter(target.chapter, false);
    // no walking there by itself: arriving starts the talk, and the voice needs
    // a tap on the page first (Chrome blocks speech before any tap). The marked
    // line in the open to-do list and the hint at the bottom say where to tap.
    ($('quests') as HTMLDetailsElement).open = true;
  } else if (jump !== null && trip.chapters[Number(jump)]) {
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
