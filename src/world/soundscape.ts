import type { Place } from './place';

type Track = 'airport'|'birds'|'boat'|'cafe'|'diner'|'hall'|'home'|'kitchen'|'office'|
  'plane'|'rain'|'shop'|'station'|'street'|'tokyo'|'waves';
type Layer = readonly [Track,number];
type Mix = readonly [Layer,Layer?,Layer?];

// The first layer fills the room. The second is local to the counter or
// window and moves across the stereo field. The third is outside the door.
const rooms:Record<string,Mix>={
  airport:[['airport',.82],['hall',.24],['street',.67]],
  lobby:[['hall',.48],['office',.26],['street',.74]],
  sushi:[['diner',.55],['kitchen',.61],['tokyo',.7]],
  cafe:[['cafe',.87],['kitchen',.22],['street',.66]],
  diner:[['diner',.77],['kitchen',.46],['street',.64]],
  bar:[['kitchen',.58],['diner',.86],['tokyo',.86]],
  seaside:[['rain',.74],['kitchen',.48],['waves',.92]],
  home:[['home',.58],['birds',.13],['street',.53]],
  park:[['birds',.78],['street',.15]],
  station:[['station',.82],['hall',.26]],
  japan:[['tokyo',.81],['shop',.32]],
  market:[['street',.68],['shop',.51]],
  street:[['street',.72],['hall',.25]],
  office:[['office',.79],['home',.24],['street',.55]],
  reception:[['home',.39],['office',.43],['street',.6]],
  gallery:[['birds',.48],['hall',.25]],
  tower:[['hall',.57],['street',.16],['street',.55]],
  boat:[['boat',.72],['waves',.29]],
  expo:[['hall',.78],['office',.33],['street',.61]],
  lecture:[['hall',.31],['office',.2],['street',.49]],
  party:[['home',.38],['hall',.55],['street',.57]],
  golf:[['birds',.62],['kitchen',.16]],
  plane:[['plane',.86]],
};
const places:Record<string,string>={
  '福岡空港':'airport', 'レンタカー':'street', 'お寿司屋さん':'sushi', '民泊':'home',
  '湯布院':'gallery', '福岡国際カントリークラブ':'golf', '福岡タワー':'tower',
  '海辺の 食堂':'seaside', '天神':'japan', '居酒屋':'bar',
  'みどり商店街':'japan','喫茶店':'cafe','まんぷく食堂':'diner','さくら荘':'park',
  '会社':'office','みどり中央駅':'station','友達の家':'home','みどり美術館':'gallery',
  'ホテル みどり':'lobby','空港':'airport','みどりクリニック':'reception',
  'みどり大学':'park','みどり商事':'office','みどり市役所':'reception','同僚の家':'home',
  "O'Hare International Airport":'airport', 'Hyatt Regency McCormick Place':'lobby',
  'Millennium Park':'park', 'Chicago River':'boat', 'McCormick Place':'expo',
  'Exhibition Hall':'expo', 'Education Sessions':'lecture', 'Willis Tower Skydeck':'tower',
  'Maple Bay Airport':'airport', 'Harbor Hotel':'lobby', 'Market Street':'market',
  'Harbor Coffee':'cafe', '해외영업팀 사무실':'office', '카페 나무그늘':'cafe',
  '한솥 식당':'diner', 'Old Town Square':'street','Maple Diner':'diner',
  '우리 집':'home','골목 시장':'market','친구 집':'party','Departures':'airport','In the Air':'plane',
};
export const soundscapeFor=(local:string)=>rooms[places[local]];

export class Soundscape {
  private readonly nodes: {gain:GainNode; source:AudioBufferSourceNode;pan:StereoPannerNode; level:number}[]=[];
  private readonly abort=new AbortController();
  private readonly door?:Place['shopDoor'];
  private readonly focus:{x:number;z:number};
  private lastUpdate=-1;

  constructor(private ctx:AudioContext,output:GainNode,place:Place,mix:Mix) {
    this.door=place.shopDoor;
    this.focus=Object.values(place.spots)[0]??place.start;
    mix.forEach((layer,i)=>{
      if(!layer || (i===2 && !this.door))return;
      const [name,level]=layer;
      const gain=ctx.createGain(),source=ctx.createBufferSource(),pan=ctx.createStereoPanner();
      gain.gain.value=0;
      source.loop=true;
      source.connect(pan).connect(gain).connect(output);
      this.nodes[i]={source,gain,pan,level};
      void fetch('./ambience/'+name+'.mp3',{signal:this.abort.signal})
        .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
          if(this.abort.signal.aborted)return;
          source.buffer=buffer;
          // These recordings are already crossfaded across the loop boundary.
          source.start(0,Math.random()*(buffer.duration-1));
        }).catch(()=>{ /* Other layers remain usable on a slow connection. */ });
    });
    this.position(place.start.x,place.start.z,place.start.facing??0);
  }

  position(x:number,z:number,yaw:number){
    const now=this.ctx.currentTime;
    if(now-this.lastUpdate<.075)return;
    this.lastUpdate=now;
    const door=this.door;
    const outside=door && door.sideOf(z)>0;
    const ajar=door && (door.open || door.moving);
    const dx=this.focus.x-x,dz=this.focus.z-z;
    const distance=Math.hypot(dx,dz);
    const side=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance);
    this.nodes.forEach(({gain,pan,level},i)=>{
      const throughDoor=i===2 ? (outside?1:ajar?.49:.08) : (outside?(ajar?.58:.075):1);
      const near=i===1 ? .52+.76/(1+distance*.26) : 1;
      gain.gain.setTargetAtTime(level*throughDoor*near,now,.24);
      if(i===1)pan.pan.setTargetAtTime(.52*side,now,.18);
    });
  }

  dispose(){
    this.abort.abort();
    for(const {source,pan,gain} of this.nodes){
      if(source.buffer)source.stop();
      source.disconnect();pan.disconnect();gain.disconnect();
    }
  }
}
