import './yatai.css';
import { canListen, listenOnce, stopListening } from './listen';
import { normalizeJa } from './match';
import { progress } from './progress';
import { speak, stopSpeaking } from './speech';
import type { World } from './world/world';

const dishes = [
  ['豚骨ラーメン', '돈코츠 라멘', 800],
  ['チャーシューメン', '차슈 라멘', 1000],
  ['餃子', '교자', 400],
  ['生ビール', '생맥주', 500],
  ['替え玉', '면 추가', 150],
] as const;
const counters = ['', '一つ', '二つ', '三つ', '四つ'];
const quantities = ['一|ひと', '二|ふた', '三|みっ', '四|よっ'];
const yen = (n: number) => n.toLocaleString('ja-JP') + '円';
type Phase = 'seat' | 'order' | 'check' | 'meal' | 'pay' | 'done';
type Line = [string, string, string];

export function parseOrder(text: string) {
  const s = normalizeJa(text);
  const items = [...s.matchAll(/ちゃしゅ(?:めん|麺|らめん)?|(?:豚骨|とんこつ)(?:らめん)?|らめん|餃子|ぎょうざ|ぎょざ|(?:生|なま)?びる|替え?玉|かえだま/g)];
  const counts = dishes.map(() => 0);
  for (const [i, m] of items.entries()) {
    const tail = s.slice(m.index! + m[0].length, items[i + 1]?.index);
    const id = m[0].startsWith('ちゃ') ? 1 : /餃|ぎょ/.test(m[0]) ? 2 : /びる/.test(m[0]) ? 3 : /玉|だま/.test(m[0]) ? 4 : 0;
    const q = quantities.findIndex(n => new RegExp('^(?:を)?(' + n + ')(?:つ|杯|皿|人前|個|本|点|$)').test(tail));
    if (/^(?:を)?(?:五|六|七|八|九|十)/.test(tail)) return null;
    counts[id] += q < 0 ? 1 : q + 1;
  }
  return items.length && counts.reduce((a,b) => a+b) <= 4 ? counts : null;
}

export function visitYatai(world: World): Promise<number | null> {
  const root = document.createElement('section');
  root.className = 'yatai';
  document.body.append(root);
  const audio = new Audio();
  const fast = (window as Window & { __machiFast?: boolean }).__machiFast;
  let phase: Phase = 'seat';
  let cart = dishes.map(() => 0);
  let party = 2;
  let korean = localStorage.getItem('yatai-ko') === '1';
  let menu = false, hint = false, choices = !canListen(), listening = false, speaking = false;
  let status = '', attempts = 0;
  const spoken = new Set<Phase>();
  let line: Line = ['hello', 'いらっしゃいませ！何名様ですか？', '어서 오세요! 몇 분이세요?'];
  let version = 0, timer = 0;
  let finish!: (completed: number | null) => void;
  const result = new Promise<number | null>(resolve => { finish = resolve; });
  let eaten = 0;
  let preparing = false;
  const count = () => cart.reduce((a,b) => a+b);
  const total = () => cart.reduce((sum,n,i) => sum + n*dishes[i][2], 0);
  const order = () => cart.map((n,i) => n ? dishes[i][0] + 'を' + counters[n] : '').filter(Boolean).join('と');
  const example = () => ({
    seat: '二人です。', order: (order() || '豚骨ラーメンを一つ') + 'お願いします。', check: 'はい、お願いします。',
    meal: 'お会計をお願いします。', pay: 'カードでお願いします。', done: '',
  })[phase];
  const help = () => ({
    seat: '인원을 말해 보세요', order: '메뉴판에서 고르거나 일본어로 주문하세요', check: '주문을 확인해 주세요',
    meal: '식사를 마치면 계산을 요청하세요', pay: '현금이나 카드로 결제해 보세요', done: '',
  })[phase];

  function stop() {
    version++;
    clearTimeout(timer);
    audio.onended = audio.onerror = audio.onplaying = null;
    audio.pause();
    stopListening();
    stopSpeaking();
    listening = speaking = false;
  }
  function close() {
    world.chefService?.clear();
    stop();
    document.removeEventListener('keydown', key);
    root.remove();
    finish(phase === 'done' ? Math.round(100 * spoken.size / (5 + attempts)) : null);
  }
  function key(e: KeyboardEvent) {
    if (e.code === 'Escape') {
      if (menu) { menu = false; draw(); } else close();
    } else if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      void mic();
    }
  }
  document.addEventListener('keydown', key);

  function say(next: Line, after?: () => void, slow = false) {
    stop();
    line = next;
    const token = version;
    speaking = true;
    status = '';
    draw();
    const end = () => {
      if (token !== version || !speaking) return;
      clearTimeout(timer);
      speaking = false;
      world.portraitMotion(phase === 'done' ? 'bow' : 'listen');
      if (after) { after(); return; }
      draw();
      if (phase !== 'done' && !menu && !choices && progress.settings.autoMic && canListen()) {
        timer = window.setTimeout(() => void mic(), 380);
      }
    };
    const start = () => { if (version === token) world.portraitMotion('speak'); };
    if (fast) { start(); timer = window.setTimeout(end, 60); return; }
    if (next[0] === 'local') {
      void speak(next[1], { pitch:.86, slow, onStart:start }).then(end);
      return;
    }
    audio.src = './yatai/' + next[0] + '.mp3';
    audio.playbackRate = slow ? 0.75 : 1;
    audio.onplaying = start;
    audio.onended = end;
    let failed = false;
    const fallback = () => {
      if (failed || token !== version || !speaking) return;
      failed = true;
      audio.pause();
      void speak(next[1], { pitch: 0.86, slow, onStart: start }).then(end);
    };
    audio.onerror = fallback;
    timer = window.setTimeout(fallback, 10000);
    void audio.play().catch(fallback);
  }

  async function mic() {
    if (preparing || speaking || listening || phase === 'done') return;
    stop();
    if (!canListen()) { choices = true; draw(); return; }
    const token = version;
    listening = true;
    choices = false;
    status = '듣고 있어요…';
    draw();
    const show = (s: string) => {
      if (version === token) root.querySelector('.yt-status')!.textContent = s;
    };
    const response = await listenOnce(show, () => show('확인 중…'));
    if (version !== token) return;
    listening = false;
    if (!response.texts.length) {
      status = response.error ? '마이크를 사용할 수 없어 선택지를 열었어요.' : '잘 안 들렸어요. 다시 말해 주세요.';
      choices = !!response.error;
      draw();
      return;
    }
    const raw = response.texts[0];
    const s = normalizeJa(raw);
    if (/もう一度|もういちど|ゆっくり/.test(s)) { say(line, undefined, true); return; }
    if (/美味し|おいし|うまい/.test(s) && phase === 'meal') {
      say(['local','ありがとうございます。スープもぜひどうぞ！','감사합니다. 국물도 드셔 보세요!']); return;
    }
    if (/お水|おみず|お冷|おひや/.test(s)) {
      say(['local','はい、お冷ですね。少々お待ちください。','네, 물이요. 잠시만 기다려 주세요.']); return;
    }
    if (/雨|あめ/.test(s) && /降|ふっ|ですね|すごい/.test(s)) {
      say(['local','よく降りますね。ゆっくりしていってください。','비가 많이 오네요. 천천히 쉬다 가세요.']); return;
    }
    if (phase === 'order' && /いくら|値段|ねだん/.test(s)) {
      const item = parseOrder(raw)?.findIndex(n=>n>0) ?? -1;
      if (item>=0) {
        const [ja,ko,cost] = dishes[item];
        say(['local',ja+'は'+yen(cost)+'です。',ko+' 가격은 '+cost+'엔입니다.']); return;
      }
    }
    if (phase === 'meal' && /すみません|すいません/.test(s) && !/会計|かいけい/.test(s)) {
      say(['ask','お会計ですか？','계산하시겠어요?']);
      return;
    }
    if (phase === 'order' && /おすすめ|お勧め/.test(s)) {
      say(['suggest','うちのおすすめは、豚骨ラーメンですよ。','저희 집은 돈코츠 라멘을 추천해요.']); return;
    }
    if (phase === 'order' && /めにゅ/.test(s) && !parseOrder(raw)) { menu = true; say(['menu','はい、メニューです。','네, 메뉴판 여기 있어요.']); return; }
    let value = '';
    if (phase === 'seat') {
      const index = [/一人|一名|ひとり/, /二人|二名|ふたり/, /三人|三名|さんにん/, /四人|四名|よにん/].findIndex(re => re.test(s));
      if (index >= 0) value = String(index + 1);
    } else if (phase === 'order') {
      const items = parseOrder(raw);
      if (items) { cart = items; value = 'order'; }
      else if (count() && /^(これ(で|を)?|それ(で|を)?)?(お願い|おねがい)(します)?$/.test(s)) value = 'order';
    } else if (phase === 'check') {
      if (/いいえ|違|ちが|変更/.test(s)) value = 'edit';
      else if (/はい|お願い|おねがい|大丈夫|だいじょうぶ/.test(s)) value = 'yes';
    } else if (phase === 'meal' && /会計|かいけい|勘定|かんじょう|いくら|ごちそう/.test(s)) value = 'bill';
    else if (phase === 'meal' && line[0] === 'ask' && /はい|おねがい|お願い/.test(s)) value = 'bill';
    else if (phase === 'pay') value = /かど|くれじっと/.test(s) ? 'card' : /現金|げんきん/.test(s) ? 'cash' : '';
    if (value) {
      if (value !== 'edit') spoken.add(phase);
      act(value);
    } else {
      attempts++;
      hint = true;
      const previous = line;
      say(['repeat','すみません、もう一度お願いします。','죄송하지만 한 번 더 말씀해 주세요.'], () => {
        line = previous;
        status = '다시 말해 주세요 · ' + raw;
        draw();
      });
    }
  }

  function act(value: string) {
    stop();
    menu = hint = false;
    status = '';
    if (phase === 'seat') {
      party = Number(value);
      world.counterPose('seated');
      phase = 'order';
      say(['seat','どうぞ、こちらへ。ご注文はお決まりですか？','이쪽으로 오세요. 주문하시겠어요?']);
    } else if (phase === 'order' && count()) {
      phase = 'check';
      say(['confirm','こちらでよろしいですか？','이대로 주문하시겠어요?']);
    } else if (phase === 'check') {
      if (value === 'edit') { spoken.delete('order'); phase = 'order'; menu = true; world.portraitMotion('listen'); draw(); return; }
      preparing = true;
      say(['cook','はい、少々お待ちくださいね。','네, 잠시만 기다려 주세요.'], () => {
        const served = () => {
          preparing = false;
          phase = 'meal';
          world.counterPose('meal');
          say(['serve','はい、お待たせしました！ごゆっくりどうぞ。','주문하신 음식 나왔습니다! 맛있게 드세요.']);
        };
        if (world.chefService) world.chefService.serve(cart,served);
        else served();
      });
    } else if (phase === 'meal') {
      world.counterPose('seated');
      world.chefService?.clear();
      phase = 'pay';
      say([String(total()), 'お会計は、' + yen(total()) + 'です。', '합계는 ' + total().toLocaleString('ko-KR') + '엔입니다.']);
    } else if (phase === 'pay') {
      phase = 'done';
      say(value === 'card' ? ['card','はい、カードでどうぞ。','네, 카드로 해 드릴게요.'] : ['cash','はい、現金ですね。','네, 현금이시군요.'],
        () => say(['thanks','ありがとうございました！また来てくださいね。','감사합니다! 또 오세요.']));
    }
  }

  function draw() {
    root.dataset.phase = preparing ? 'preparing' : phase;
    const buttons = {
      seat: [['1','一人です'],['2','二人です'],['3','三人です'],['4','四人です']],
      order: count() ? [['order','注文する · 주문하기']] : [],
      check: [['yes','はい · 네'],['edit','変更 · 수정']],
      meal: [['bill','お会計 · 계산 요청']], pay: [['cash','現金 · 현금'],['card','カード · 카드']], done: [],
    }[phase];
    const food = (i: number) => '<i class="yt-food f' + i + '"></i>';
    const bill = cart.map((n,i) => n ? '<span>' + dishes[i][0] + ' × ' + n + '</span>' : '').join(' ');
    const served = phase === 'meal';
    root.innerHTML = `
      <div class="yt-top"><span>天神屋台　/　${phase === 'seat' ? '博多' : party+'名様'}</span>
        <button data-do="ko" aria-pressed="${korean}">한글 자막 ${korean?'ON':'OFF'}</button>
        <button data-do="close" aria-label="대화 닫기">✕</button></div>
      ${phase === 'order' ? '<button class="yt-sign" data-do="menu">お品書き　메뉴판 '+(count()?'· '+count():'')+'</button>' : ''}
      ${menu ? `<aside class="yt-menu"><header>お品書き <button data-do="menu">닫기 ✕</button></header>
        ${dishes.map(([ja,ko,price],i) => `<div>${food(i)}<span lang="ja">${ja}<small>${ko} · ${yen(price)}</small></span>
          <button data-do="-${i}" aria-label="${ko} 빼기" ${!cart[i]?'disabled':''}>−</button>${cart[i]}<button data-do="+${i}" aria-label="${ko} 추가" ${count()>=4?'disabled':''}>＋</button></div>`).join('')}
        <footer>최대 4개 · ${yen(total())}<button data-do="menu">선택 완료</button></footer></aside>` : ''}
      ${served && eaten < count() ? '<div class="yt-tray" aria-label="제공된 음식">'+cart.flatMap((n,i) => Array(n).fill('<i>'+dishes[i][1]+'</i>')).slice(eaten).join('')+'</div>' : ''}
      ${served && !speaking && !listening && eaten < count() ? '<button class="yt-eat" data-do="eat">いただきます · 식사하기</button>' : ''}
      <div class="yt-bottom">
        ${(!preparing && phase === 'check') || phase === 'pay' || phase === 'done' ? '<div class="yt-bill">'+bill+'　<span>'+yen(total())+'</span></div>' : ''}
        <div class="yt-sub" lang="ja" aria-live="polite"></div>
        ${korean?'<div class="yt-ko">'+line[2]+'</div>':''}
        ${preparing ? '' : phase === 'done' ? `<div class="yt-review">직접 말하기 ${spoken.size}/5 · 다시 시도 ${attempts}회</div><button data-do="close">골목으로 돌아가기</button>` :
          `${hint ? '<div class="yt-example" lang="ja">'+example()+'</div>':''}
          <div class="yt-status"></div>
          <div class="yt-controls">
            <button data-do="hint">힌트</button><button data-do="slow" ${speaking?'disabled':''}>느리게</button>
            <button class="yt-mic" data-do="mic" ${speaking?'disabled':''}>${speaking?'듣는 중': listening?'■ 중지':'● 말하기'}</button>
            <button data-do="again" ${speaking?'disabled':''}>다시 듣기</button><button data-do="choices">보기</button>
          </div>
          ${!speaking && (choices || phase === 'check' || phase === 'order') ? '<div class="yt-options">'+buttons.map(([key,title]) => '<button data-do="act:'+key+'">'+title+'</button>').join('')+'</div>':''}`}
      </div>`;
    root.querySelector('.yt-sub')!.textContent = line[1];
    if (preparing) return;
    const msg = root.querySelector('.yt-status');
    if (msg) msg.textContent = status || (speaking ? '' : help());
    root.dataset.expect = example();

  }

  root.onclick = e => {
    const key = (e.target as HTMLElement).closest('button')?.dataset.do;
    if (!key) return;
    if (key === 'close') return close();
    if (preparing && key !== 'ko') return;
    if (key === 'eat' && phase === 'meal' && eaten < count()) {
      stop();
      world.chefService?.eat(eaten);
      eaten++;
      status = eaten === count() ? '식사를 마쳤어요. お会計をお願いします。' : '다음 요리도 드셔 보세요.';
      if (eaten === count()) world.counterPose('seated');
      draw();
      return;
    }
    if (key === 'mic' && !listening) return void mic();
    if (key === 'slow' || key === 'again') return say(line, undefined, key === 'slow');
    if (key.startsWith('act:')) return act(key.slice(4));
    if (key === 'ko') {
      korean = !korean;
      localStorage.setItem('yatai-ko', korean ? '1' : '0');
    } else if (key === 'hint') hint = !hint;
    else {
      if (!speaking) { stop(); status = ''; }
      if (key === 'menu') { menu = !menu; if (count() && !menu) hint = true; }
      if (key === 'choices') { choices = !choices; if (phase === 'order') menu = true; }
      if (/^[+-]/.test(key)) cart[Number(key[1])] += key[0] === '+' ? 1 : -1;
    }
    draw();
  };
  say(line);
  return result;
}
