import * as Phaser from 'phaser';
import './style.css';
import { loadCourse } from './content';
import { DialogueWindow } from './dialogue';
import { progress } from './progress';
import { TownScene, type TownHooks } from './TownScene';
import { npcs } from './town';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function start() {
  const course = await loadCourse('ja');
  // warn (instead of failing later) if Mylingo renamed a conversation
  const missing = npcs.filter((n) => !course.dialogueById.has(n.dialogue));
  if (missing.length) console.warn('dialogues not found:', missing.map((n) => n.dialogue));

  const dialogue = new DialogueWindow(course);
  const talkButton = $<HTMLButtonElement>('talk-button');
  const progressPill = $('progress');
  const showJa = $<HTMLInputElement>('show-ja');
  showJa.checked = progress.showJapanese;
  showJa.addEventListener('change', () => (progress.showJapanese = showJa.checked));

  const updateProgress = () => {
    const done = npcs.filter((n) => progress.isDone(n.dialogue)).length;
    progressPill.textContent = `대화 ${done}/${npcs.length}`;
  };
  updateProgress();

  const scene = new TownScene();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#86c06c',
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [],
  });

  const hooks: TownHooks = {
    isDone: (npc) => progress.isDone(npc.dialogue),
    onNear: (npc) => {
      talkButton.classList.toggle('hidden', !npc);
      if (npc) talkButton.textContent = `💬 ${npc.name}에게 말 걸기`;
    },
    onTalk: async (npc) => {
      talkButton.classList.add('hidden');
      const result = await dialogue.open(npc.dialogue, npc.name);
      if (result.completed) progress.finish(npc.dialogue, result.accuracy);
      updateProgress();
      scene.endTalk();
    },
  };

  game.scene.add('town', scene, true, { hooks });
  talkButton.addEventListener('click', () => scene.talk());
  $('loading').remove();
}

start().catch((e: unknown) => {
  console.error(e);
  $('loading').textContent = '마을을 불러오지 못했어요. 새로고침해 주세요.';
});
