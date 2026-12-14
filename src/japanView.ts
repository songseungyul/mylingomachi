import type { NpcDef } from './trip';
import './japan.css';

function tile(el: HTMLElement, url: string, index: number, cols = 3, rows = 2) {
  el.style.backgroundImage = 'url("'+url+'")';
  el.style.backgroundSize = cols*100+'% '+rows*100+'%';
  el.style.backgroundPosition = index%cols*100/(cols-1)+'% '+Math.floor(index/cols)*100/(rows-1)+'%';
}

const items: Record<string,number> = {
  'chi-d1':0,'chi-d2':1,'chi-d4':3,'chi-d8':10,'chi-d15':10,'chi-d17':0,'en-u01-d1':0,'en-u09-d1':1,
  'en-u02-d1':7,'en-u24-d1':7,'en-u03-d1':3,
  'trip-d1':0,'trip-d2':1,'trip-d4':0,'trip-d5':2,'trip-d6':3,'trip-d9':10,
  'trip-d10':4,'trip-d12':6,'trip-d15':5,'trip-d16':11,
  'ja-u04-d2':7,'ja-u04-d3':11,'ja-u05-d1':8,'ja-u05-d2':8,'ja-u21-d1':10,
  'ja-u22-d1':3,'ja-u31-d1':9,'ja-u47-d1':1,'ja-u59-d1':8,
};
const names = ['여권','여행 가방','차 키','카드 키','초밥','해산물덮밥','고로케','커피','셔츠','과일','표','영수증'];

export function encounter(npc: NpcDef, dialogue: string) {
  const stage = document.createElement('section');
  stage.className = 'jp-stage';
  if (npc.phone) stage.classList.add('jp-call');
  const item = items[dialogue];
  // Reveal the item with the relevant line, or serve it after the order.
  const cues: Record<string,number> = {
    'chi-d4':6,'chi-d8':4,'chi-d15':4,'en-u02-d1':6,'en-u24-d1':6,'chi-d17':2,
    'trip-d4':2,'trip-d6':2,'trip-d9':2,'trip-d10':9,'trip-d12':2,'trip-d15':4,
    'trip-d16':1,'ja-u04-d2':2,'ja-u04-d3':1,'ja-u21-d1':1,'ja-u22-d1':1,
  };
  const onLine = (index:number) => {
    if (dialogue === 'chi-d17' && index >= 6) {
      tile(stage.querySelector('i')!, './japan/prop0.webp',10,4,3);
      propName = '탑승권';
      stage.querySelector('span')!.textContent = '탑승권 받기';
    }
    if (index >= (cues[dialogue] ?? 0)) stage.classList.add('has-item');
  };
  const decisions: Record<string,string> = {
    tea:'홍차', cash:'현금 결제', oneway:'편도 1장', apples:'사과 3개', tempura:'튀김 1인분',
    ship:'배편', air:'항공편', refund:'환불', table:'테이블석', tuna:'참치 추천', salmon:'연어 초밥',
    croquettes:'고로케 2개', takeout:'포장', bowls:'덮밥 2개', coffee:'커피 1잔', oolong:'우롱차 3잔',
    milk:'밀크 커피', breakfast:'조식 추가', clean:'청소 요청', key:'카드 키 2장', extraKey:'카드 키 3장',
    onions:'양파 제외', card:'카드 결제', inside:'실내 좌석', window:'창가 좌석', aisle:'통로 좌석',
    onePlate:'연어 1접시', twoPlates:'연어 2접시', eight:'3명 · 오후 8시', nine:'3명 · 오후 9시',
  };
  const changes = new Map<string,string>();
  const receipt = document.createElement('div');
  receipt.className = 'scene-decisions';
  stage.append(receipt);
  let propName = names[item];
  function onEffect(key:string) {
    const replaces: Record<string,string> = {
      salmon:'tuna', onePlate:'salmon', twoPlates:'salmon', air:'ship', aisle:'window', extraKey:'key',
    };
    changes.delete(replaces[key]);
    if (decisions[key]) changes.set(key,decisions[key]);
    receipt.textContent = [...changes.values()].join(' · ');
    if (item === 7 && key === 'tea') {
      propName = '홍차';
      stage.classList.add('tea');
      stage.querySelector('.jp-prop span')!.textContent = '홍차 받기';
    }
  }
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
      label.textContent = large ? '확인' : propName+' 다시 보기';
      prop.setAttribute('aria-pressed',String(large));
    };
    stage.append(prop);
  }
  document.body.append(stage);
  return { onLine, onEffect, close: () => stage.remove() };
}
