// WINDWARD POST shell: input (keyboard/mouse/touch), game loop, screens,
// localStorage meta (best score / campaigns won), daily seed, and the
// ?shot= staging that renders real seeded states for the screenshots.
import {newGame,startLeg,step,buy,repair,applyEvent,nextRoute,autopilot,bearing,stats} from './engine.js';
import {draw,buttons,W,H} from './render.js';
import {audioInit,audioWind,audioMute,sfx} from './audio.js';

const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const params=new URLSearchParams(location.search);
const today=new Date();
const dailySeed=params.has('seed')?Number(params.get('seed'))
  :today.getFullYear()*10000+(today.getMonth()+1)*100+today.getDate();
let meta={best:0,wins:0};
try{ meta={...meta,...JSON.parse(localStorage.getItem('windward-post-meta')||'{}')}; }catch(e){}
let g=newGame(dailySeed); g.meta=meta;
startLeg(g,0); g.screen='title'; // living scene behind the title
const keys={};
let last=performance.now(), varioBeep=0;

function saveMeta(){
  meta.best=Math.max(meta.best,g.score);
  try{ localStorage.setItem('windward-post-meta',JSON.stringify(meta)); }catch(e){}
}
function act(action){
  audioInit(); sfx.click();
  if(action==='start'){ g.routeIdx=0; startLeg(g,0); }
  else if(action==='map'){ g.screen='map'; }
  else if(action==='launch'){ startLeg(g,g.routeIdx); }
  else if(action==='help'){ g.help=!g.help; }
  else if(action==='repair'){ g.message=repair(g); }
  else if(action==='next'){ const r=nextRoute(g); if(r==='win'){meta.wins++;sfx.win();saveMeta();} }
  else if(action==='restart'){ const keep=g.meta; g=newGame(dailySeed+Math.floor(Math.random()*999)); g.meta=keep;
    startLeg(g,0); g.screen='title'; }
  else if(action.startsWith('glider:')){ g.message=buy(g,'glider',Number(action.slice(7))); sfx.coin(); }
  else if(action.startsWith('upgrade:')){ g.message=buy(g,'upgrade',Number(action.slice(8))); sfx.coin(); }
  else if(action.startsWith('event:')){ g.message=applyEvent(g,Number(action.slice(6))); sfx.coin(); }
}
canvas.addEventListener('pointerdown',e=>{
  const r=canvas.getBoundingClientRect();
  const x=(e.clientX-r.left)*W/r.width, y=(e.clientY-r.top)*H/r.height;
  const b=[...buttons].reverse().find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
  if(b) act(b.action);
});
addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()]=true; audioInit();
  if(e.key===' '){ keys.brake=true; e.preventDefault(); }
  if(e.key.toLowerCase()==='h') g.help=!g.help;
  if(e.key.toLowerCase()==='p') g.paused=!g.paused;
  if(e.key.toLowerCase()==='m'&&g.screen!=='fly') g.screen='map';
  if(e.key.toLowerCase()==='m'&&g.screen==='fly') g.message='Chart opens at the next landing';
  if(e.key==='Enter'&&g.screen==='title') act('start');
  if(e.key==='Enter'&&g.screen==='map') act('launch');
});
addEventListener('keyup',e=>{ keys[e.key.toLowerCase()]=false;
  if(e.key===' ') keys.brake=false; });
document.querySelectorAll('#touch button').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;audioInit();});
  b.addEventListener('pointerup',()=>keys[k]=false);
  b.addEventListener('pointerleave',()=>keys[k]=false);
});
function input(){
  return {bank:(keys.arrowright||keys.d||keys.right?1:0)-(keys.arrowleft||keys.a||keys.left?1:0),
    pitch:(keys.arrowup||keys.w||keys.up?1:0)-(keys.arrowdown||keys.s||keys.down?1:0),
    brake:!!keys.brake};
}
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  if(g.screen==='fly'&&!g.paused&&!g.help&&!params.has('shot')){
    const ev=step(g,input(),dt);
    for(const e of ev){ if(e==='ring')sfx.ring(g.leg.chain);
      if(e==='thermal')sfx.thermal(); if(e==='storm')sfx.storm();
      if(e==='crash')sfx.crash(); if(e==='land'){sfx.land();saveMeta();}
      if(e==='lose'){sfx.lose();saveMeta();} }
    audioWind(g.leg.speed,g.leg.vario);
    varioBeep-=dt;
    if(g.leg.inThermal&&varioBeep<=0){ sfx.thermal(); varioBeep=0.9; }
  }
  draw(ctx,g);
  requestAnimationFrame(frame);
}

// --- Screenshot staging: real states, seeded, via ?shot=cover|title|delivered|hangar
function stageCover(){
  g.routeIdx=7; g.credits=640; g.score=2480; g.glider=2; g.ownedGliders=[0,1,2];
  g.upgrades=[0,3,6,9]; startLeg(g,7);
  const leg=g.leg, to=leg.to, h=bearing(leg.from,to);
  leg.heading=h; leg.x=to.x-Math.sin(h)*1750; leg.y=to.y+Math.cos(h)*1750;
  leg.alt=640; leg.speed=54; leg.bank=0.44; leg.pitch=0.08; leg.vario=3.6;
  leg.chain=3; leg.ringsHit=3; leg.scoreLeg=360; leg.hull=stats(g).hullMax*0.82;
  leg.inThermal=true; leg.myProg=0.46; leg.time=74; g.annotate=true;
  // Three rings threaded behind, three glowing ahead in a curving chain.
  const ringAt=[[-520,-160],[-360,60],[-210,-40],[560,240],[1150,180],[1750,120],[2300,60]];
  const ringAlt=[560,590,620,700,735,765,785];
  leg.rings.forEach((r,i)=>{ const [d,lat]=ringAt[i]||[2200,0];
    r.x=leg.x+Math.sin(h)*d+Math.cos(h)*lat; r.y=leg.y-Math.cos(h)*d+Math.sin(h)*lat;
    r.alt=ringAlt[i]||700; r.hit=i<3; });
  const rx=Math.cos(h), ry=Math.sin(h);
  leg.thermals[0]={x:leg.x+Math.sin(h)*780-rx*500,y:leg.y-Math.cos(h)*780-ry*500,
    r:340,lift:9.4,phase:1.2};
  leg.thermals[1]={x:leg.x+Math.sin(h)*1900-rx*650,y:leg.y-Math.cos(h)*1900-ry*650,
    r:300,lift:8.2,phase:3.1};
  leg.storms[0]={x:leg.x+Math.sin(h)*2600+rx*1850,y:leg.y-Math.cos(h)*2600+ry*1850,
    r:620,name:'Stormledger Front',vx:0,vy:0};
  leg.trail=Array.from({length:40},(_,i)=>({x:leg.x-Math.sin(h)*i*26+Math.sin(i*0.4)*36,
    y:leg.y+Math.cos(h)*i*26,alt:leg.alt-i*2.2}));
  leg.rivals.forEach((rv,i)=>rv.prog=0.34+i*0.024);
  leg.msg='◎ CHAIN ×3 · +180'; leg.msgT=2.95; g.screen='fly';
}
const shot=params.get('shot');
if(shot==='cover') stageCover();
else if(shot==='title'){ stageCover(); g.annotate=false; g.screen='title'; }
else if(shot==='delivered'){ stageCover(); g.annotate=false;
  g.debrief={route:g.leg.route,cargo:{icon:'MEDS',name:'medicine vials'},pay:315,
    ringScore:360,smooth:80,place:2,placeBonus:144,total:899,hullPct:82,
    time:64,rings:5,ringsTotal:6,chain:4};
  g.event={id:0,text:'A fisher waves a spare thermos.',
    a:'Take the tea (+hull)',b:'Trade a stamp (+credits)'};
  g.screen='debrief'; }
else if(shot==='hangar'){ g.credits=1280; g.score=2480; g.routeIdx=7;
  g.glider=2; g.ownedGliders=[0,1,2]; g.upgrades=[0,3,6,9,12];
  startLeg(g,7); g.annotate=false; g.screen='map'; }
else if(shot==='win'){ stageCover(); g.legsDone=36; g.score=18420;
  g.credits=2310; g.bestChain=6; g.screen='win'; }
else if(shot==='lose'){ stageCover(); g.legsDone=11; g.score=5210; g.screen='lose'; }
window.__windward={g,act,startLeg,step,autopilot}; // playtest hook
draw(ctx,g);
requestAnimationFrame(frame);
