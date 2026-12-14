import type { Chapter, NpcDef } from './trip';
import type { SpeakerMotion } from './dialogue';
import { doors, portraitUrl } from './world/japan';
import './japan.css';

function tile(el: HTMLElement, url: string, index: number, cols = 3, rows = 2) {
  el.style.backgroundImage = 'url("'+url+'")';
  el.style.backgroundSize = cols*100+'% '+rows*100+'%';
  el.style.backgroundPosition = index%cols*100/(cols-1)+'% '+Math.floor(index/cols)*100/(rows-1)+'%';
}

export function entrance(chapter: Chapter, resume: () => void) {
  const index = doors[chapter.local];
  if (index === undefined) return null;
  const entry = document.createElement('button');
  entry.className = 'jp-entry';
  entry.innerHTML = '<i></i><i></i><span><b lang="ja"></b>문 열고 들어가기 · E</span>';
  entry.querySelector('b')!.textContent = chapter.local;
  for (const panel of entry.querySelectorAll('i')) tile(panel,'./japan/door0.webp',index);
  document.body.append(entry);
  const key = (e: KeyboardEvent) => {
    if (!document.querySelector('#settings.hidden') || !['KeyE','KeyW','ArrowUp'].includes(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open();
  };
  function remove() {
    window.removeEventListener('keydown',key,true);
    entry.remove();
  }
  function open() {
    if (entry.disabled) return;
    entry.disabled = true;
    entry.classList.add('opening');
    window.removeEventListener('keydown',key,true);
    resume();
    window.setTimeout(remove, 760);
  }
  entry.onclick = open;
  window.addEventListener('keydown',key,true);
  return { open, remove };
}

const items: Record<string,number> = {
  'trip-d1':0,'trip-d2':1,'trip-d4':0,'trip-d5':2,'trip-d6':3,'trip-d9':10,
  'trip-d10':4,'trip-d12':6,'trip-d15':5,'trip-d16':11,
  'ja-u04-d2':7,'ja-u04-d3':11,'ja-u05-d1':8,'ja-u05-d2':8,'ja-u21-d1':10,
  'ja-u22-d1':3,'ja-u31-d1':9,'ja-u47-d1':1,'ja-u59-d1':8,
};
const names = ['여권','여행 가방','차 키','카드 키','초밥','해산물덮밥','고로케','커피','셔츠','과일','표','영수증'];

export function encounter(chapter: Chapter, npc: NpcDef, dialogue: string) {
  const stage = document.createElement('section');
  stage.className = 'jp-stage';
  const status = document.createElement('div');
  status.className = 'jp-status';
  status.lang = 'ja';
  const id = npc.portrait;
  if (id !== undefined) {
    const frame = document.createElement('div');
    frame.className = 'jp-frame';
    const photo = document.createElement('div');
    tile(photo,portraitUrl(id),id%6);
    frame.append(photo);
    const bg = frame.cloneNode(true) as HTMLElement;
    bg.classList.add('jp-blur');
    stage.append(bg,frame);
  } else {
    stage.classList.add('jp-call');
    const phone = document.createElement('div');
    phone.innerHTML = '<i>☎</i>';
    phone.append(npc.name.replace(/^[^가-힣]+/,''));
    stage.append(phone);
  }
  const item = items[dialogue];
  // Reveal the item with the relevant line, or serve it after the order.
  const cues: Record<string,number> = {
    'trip-d4':2,'trip-d6':2,'trip-d9':2,'trip-d10':7,'trip-d12':2,'trip-d15':4,
    'trip-d16':1,'ja-u04-d2':2,'ja-u04-d3':1,'ja-u21-d1':1,'ja-u22-d1':1,
  };
  const onLine = (index:number) => {
    if (index >= (cues[dialogue] ?? 0)) stage.classList.add('has-item');
  };
  if (item !== undefined) {
    const prop = document.createElement('button');
    prop.className = 'jp-prop';
    prop.innerHTML = '<i></i><span></span>';
    tile(prop.querySelector('i')!, './japan/prop0.webp',item,4,3);
    const label = prop.querySelector('span')!;
    const action = ['여권 보여 주기','짐 확인하기','차 키 받기','키 받기','초밥 받기','덮밥 받기',
      '고로케 받기','커피 받기','셔츠 살펴보기','과일 살펴보기','표 받기','영수증 받기'][item];
    label.textContent = action;
    prop.onclick = () => {
      const large = prop.classList.toggle('inspect');
      label.textContent = large ? '확인' : names[item]+' 다시 보기';
      prop.setAttribute('aria-pressed',String(large));
    };
    stage.append(prop);
  }
  function motion(state: SpeakerMotion) {
    stage.dataset.motion = state;
    status.textContent = (npc.phone ? '通話中' : chapter.local) + (state==='speak' ? '　▂▅▇▃' : '');
  }
  motion('listen');
  stage.append(status);
  document.body.append(stage);
  return {motion,onLine,close:()=>stage.remove()};
}
