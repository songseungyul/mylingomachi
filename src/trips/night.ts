import type { Trip } from '../trip';
import { buildNight } from '../world/places/night';

export const night: Trip = {
  id: 'night', lang: 'ja', flag: '🏮', title: '텐진의 밤', langLabel: '일본어 · 1인칭 체험 BETA',
  sub: '등불이 켜진 골목을 걸어 <b>라멘 포장마차</b>에 들러요.<br>인원을 말하고 메뉴를 골라 주문한 뒤 계산해 보세요.',
  micTest: 'こんにちは', party: [], me: { shirt: 0x111827, pants: 0x111827 },
  chapters: [{
    local: '天神屋台', ko: '텐진 포장마차', pron: '텐진 야타이', day: '후쿠오카  ·  19:30',
    build: buildNight,
    arrive: '붉은 등이 달린 라멘집 앞에서 E를 누르거나 문을 클릭하세요. 안으로 들어가 카운터에 다가가면 사장님이 말을 걸어요.',
    npcs: [{
      id: 'chef', name: '포장마차 사장님', pitch: 0.86, required: true,
      look: { shirt: 0xfff4db, pants: 0x243142, apron: 0x243142, hat: { kind: 'bandana', color: 0x912d24 } },
      dialogues: ['ja-u04-d1', 'ja-u04-d3'],
    }],
    toLeave: 'required', exit: { label: '골목을 나가기', icon: '🌙', travel: '' },
  }],
  ending: { kicker: 'また来てください！', title: '텐진의 밤을 마쳤어요', stay: '골목 더 둘러보기' },
};
