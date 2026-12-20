// WINDWARD POST flight engine: pure simulation, no DOM, so a headless bot
// can playtest it. One twist rules everything: NO ENGINE. Altitude is
// currency, thermals are income, diving buys speed, banking in a thermal
// is how you climb. Land the mail on the target runway to bank the leg.
import {ISLANDS,ROUTES,GLIDERS,UPGRADES,WEATHERS,RIVALS,EVENTS,CARGO} from './data.js';

export function rng(seed){ let a=seed>>>0||1; return ()=>{
  a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const angDiff=(a,b)=>{ let d=(a-b)%(Math.PI*2);
  if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2; return d; };
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const bearing=(a,b)=>Math.atan2(b.x-a.x,-(b.y-a.y)); // 0=N, clockwise
export const deg=r=>((r*180/Math.PI)%360+360)%360;

// Island layout: a seeded archipelago ring, same for a given campaign seed.
export function layout(seed){
  const r=rng(seed^0x51ab);
  return ISLANDS.map((is,i)=>{
    return {...is,x:(i%6)*1180-2950+(r()-0.5)*620,
      y:Math.floor(i/6)*1060-1590+(r()-0.5)*560,
      r:340+((i*53)%4)*90, runway:(i*47)%360, peak:60+((i*29)%5)*45};
  });
}

export function newGame(seed=20261219){
  return {seed, islands:layout(seed), routeIdx:0, credits:140, score:0,
    glider:0, ownedGliders:[0], upgrades:[], hullBonus:0,
    screen:'title', leg:null, log:[], wins:0, legsDone:0, bestChain:0,
    event:null, debrief:null, day:1, weather:0, paused:false, help:false,
    message:'', msgT:0};
}
export function stats(g){
  const gl=GLIDERS[g.glider]; let sink=gl.sink,lift=1,ring=170,cargo=1,hull=gl.hull,speed=0;
  for(const id of g.upgrades){ const u=UPGRADES[id];
    if(u.kind==='sink')sink+=u.amount; if(u.kind==='lift')lift+=u.amount;
    if(u.kind==='ring')ring+=u.amount; if(u.kind==='cargo')cargo+=u.amount;
    if(u.kind==='hull')hull+=u.amount; if(u.kind==='speed')speed+=u.amount; }
  return {glider:gl,sink:Math.max(0.55,sink),lift,ring,cargo,hullMax:hull,cruise:gl.cruise+speed};
}

// Start a mail leg: spawn high over the origin, rings + thermals threaded
// toward the destination, named storm fronts drifting across the lane.
export function startLeg(g,routeIdx=g.routeIdx){
  const route=ROUTES[routeIdx], from=g.islands[route.from], to=g.islands[route.to];
  const r=rng(g.seed*31+routeIdx*1013);
  const weather=WEATHERS[(routeIdx*5+Math.floor(r()*3))%12]; g.weather=weather.id;
  const rings=[],thermals=[],storms=[];
  for(let i=0;i<route.rings;i++){ const t=(i+1)/(route.rings+1);
    rings.push({x:from.x+(to.x-from.x)*t+(r()-0.5)*420,
      y:from.y+(to.y-from.y)*t+(r()-0.5)*420, alt:260+r()*340, hit:false,id:i}); }
  for(let i=0;i<14;i++){ const t=0.06+r()*0.78; // keep finals thermal-free
    thermals.push({x:from.x+(to.x-from.x)*t+(r()-0.5)*1300,
      y:from.y+(to.y-from.y)*t+(r()-0.5)*1300, r:230+r()*160,
      lift:5.5+r()*6.5, phase:r()*6.28}); }
  for(let i=0;i<route.storms;i++){ const t=0.3+0.45*r();
    storms.push({x:from.x+(to.x-from.x)*t+(r()-0.5)*700,
      y:from.y+(to.y-from.y)*t+(r()-0.5)*700, r:420+r()*260,
      name:WEATHERS[(weather.id+i*3)%12].name, vx:(r()-0.5)*6, vy:(r()-0.5)*6}); }
  const st=stats(g);
  g.leg={route,from,to,weather,rings,thermals,storms,
    x:from.x,y:from.y,alt:680,speed:st.cruise+10,heading:bearing(from,to),
    bank:0,pitch:0,vario:0,hull:Math.min(st.hullMax,g.hullCarry??st.hullMax),time:0,chain:0,ringsHit:0,
    inThermal:false,inStorm:false,stall:false,landed:false,crashed:false,
    rivals:RIVALS.map(rv=>({name:rv.name,prog:0,skill:rv.skill*(0.9+r()*0.25)})),
    distTotal:dist(from,to),scoreLeg:0,msg:'',msgT:0,trail:[]};
  g.screen='fly'; g.debrief=null; g.event=null;
  return g.leg;
}

function say(leg,text){ leg.msg=text; leg.msgT=3.2; }

// One physics step. input: {bank:-1..1, pitch:-1..1 (1=climb), brake:bool}
export function step(g,input,dt){
  const leg=g.leg; if(!leg||leg.landed||leg.crashed) return [];
  const st=stats(g), ev=[]; leg.time+=dt;
  // Bank rolls the glider; heading follows bank. Pitch trades speed/altitude.
  leg.bank+= (clamp(input.bank||0,-1,1)*0.98-leg.bank)*Math.min(1,dt*4.4);
  leg.pitch+=(clamp(input.pitch||0,-1,1)*0.46-leg.pitch)*Math.min(1,dt*3.4);
  leg.heading+=Math.sin(leg.bank)*dt*0.72*(34/Math.max(16,leg.speed));
  const stallSpeed=17;
  leg.stall=leg.speed<stallSpeed;
  if(leg.stall) leg.pitch=Math.min(leg.pitch,-0.18);
  // Energy exchange: diving buys speed, climbing spends it. Drag bleeds both.
  leg.speed+=(-Math.sin(leg.pitch)*12.5 - (leg.speed-st.cruise)*0.04
    - (input.brake?9.5:0) - Math.abs(leg.bank)*0.3)*dt;
  leg.speed=clamp(leg.speed,11,94);
  // Thermals: lift is income, and banking inside one is the raise.
  let lift=0; leg.inThermal=false;
  for(const th of leg.thermals){ const d=Math.hypot(leg.x-th.x,leg.y-th.y);
    if(d<th.r){ const core=1-d/th.r;
      const bankBonus=1+Math.abs(leg.bank)*1.15;
      lift=Math.max(lift,th.lift*core*bankBonus*st.lift); leg.inThermal=true; } }
  // Storm fronts: turbulence + hull wear; counter is altitude or detour.
  leg.inStorm=false;
  for(const s of leg.storms){ s.x+=s.vx*dt; s.y+=s.vy*dt;
    if(Math.hypot(leg.x-s.x,leg.y-s.y)<s.r && leg.alt<760){
      leg.inStorm=true; leg.hull-=dt*0.3;
      leg.bank+=Math.sin(leg.time*7+s.r)*dt*0.7; lift-=1.2;
      if(Math.random()<dt*0.4) ev.push('storm'); } }
  lift=Math.min(lift,7.6);
  leg.vario=Math.sin(leg.pitch)*leg.speed*0.8 - st.sink
    - Math.abs(leg.bank)*0.55 + lift - (input.brake?1.6:0);
  leg.alt+=leg.vario*dt;
  // Wind drift from the named weather front.
  const wdir=leg.weather.dir*Math.PI/180;
  const vx=Math.sin(leg.heading)*leg.speed + Math.sin(wdir)*leg.weather.wind;
  const vy=-Math.cos(leg.heading)*leg.speed - Math.cos(wdir)*leg.weather.wind;
  leg.x+=vx*dt; leg.y+=vy*dt;
  leg.trail.push({x:leg.x,y:leg.y,alt:leg.alt});
  if(leg.trail.length>90) leg.trail.shift();
  if(leg.msgT>0) leg.msgT-=dt;
  // Rings: thread them for chain-multiplied score.
  for(const ring of leg.rings){ if(ring.hit) continue;
    if(Math.hypot(leg.x-ring.x,leg.y-ring.y)<st.ring && Math.abs(leg.alt-ring.alt)<115){
      ring.hit=true; leg.ringsHit++; leg.chain++;
      g.bestChain=Math.max(g.bestChain,leg.chain);
      const pts=Math.round(60*leg.chain*st.cargo); leg.scoreLeg+=pts;
      say(leg,`RING ${leg.ringsHit}/${leg.rings.length} · CHAIN ×${leg.chain} · +${pts}`);
      ev.push('ring'); } }
  // Rivals race the same lane; their progress prices your finish bonus.
  const myProg=1-dist(leg,leg.to)/leg.distTotal;
  for(const rv of leg.rivals) rv.prog=Math.min(1,rv.prog+dt*rv.skill*st.cruise/leg.distTotal*1.02);
  leg.myProg=clamp(myProg,0,1);
  // Landing: low, slow, roughly aligned with the runway heading.
  const dTo=dist(leg,leg.to), rwy=leg.to.runway*Math.PI/180;
  const aligned=Math.abs(angDiff(leg.heading,rwy))<1.45||Math.abs(angDiff(leg.heading,rwy+Math.PI))<1.45;
  leg.canLand=dTo<leg.to.r*0.95 && leg.alt<90;
  if(leg.alt<=Math.max(112,leg.to.peak*0.45) && dTo<leg.to.r*1.35){
    if(leg.speed<56 && aligned) return landLeg(g,ev);
    if(leg.speed>=56){ leg.hull-=4; leg.alt=175; leg.speed=41;
      say(leg,'TOO FAST — bounced off the runway! Flare with SPACE.'); ev.push('crash'); }
    else { leg.hull-=5; leg.alt=165; leg.speed=39;
      say(leg,`CROSSWIND LANDING — align with runway ${String(leg.to.runway).padStart(3,'0')}°`); ev.push('crash'); }
  }
  if(leg.alt<=4){ // ditched: a fishing boat tows you back into the breeze, once
    if(!leg.ditched){ leg.ditched=true; leg.hull-=8; leg.alt=195; leg.speed=38;
      say(leg,'DITCHED! A fishing boat towed you back up (-8 hull).'); ev.push('crash'); }
    else { leg.alt=4; leg.hull-=dt*3.5; leg.speed=Math.max(14,leg.speed-dt*8);
      if(leg.hull>0 && leg.inThermal) leg.alt=80;
      say(leg,'DITCHED AGAIN! Find a thermal or the leg is lost.'); } }
  if(leg.hull<=0){ leg.crashed=true; g.screen='lose'; ev.push('lose'); }
  if(leg.inThermal && lift>4 && Math.random()<dt*0.5) ev.push('thermal');
  return ev;
}

export function landLeg(g,ev=[]){
  const leg=g.leg, st=stats(g); leg.landed=true; g.hullCarry=leg.hull;
  const cargo=CARGO[leg.route.cargo];
  const place=1+leg.rivals.filter(rv=>rv.prog>=1).length;
  const smooth=leg.speed<30?80:leg.speed<38?45:15;
  const hullPct=Math.round(leg.hull/st.hullMax*100);
  const pay=Math.round((leg.route.pay+cargo.pay)*st.cargo);
  const placeBonus=Math.max(0,(10-place))*18;
  const total=pay+leg.scoreLeg+smooth+placeBonus;
  g.credits+=pay+placeBonus; g.score+=total; g.legsDone++; g.wins++;
  g.debrief={route:leg.route,cargo,pay,ringScore:leg.scoreLeg,smooth,
    place,placeBonus,total,hullPct,time:leg.time,rings:leg.ringsHit,
    ringsTotal:leg.rings.length,chain:leg.chain};
  g.event=EVENTS[(g.routeIdx*7+g.day)%EVENTS.length];
  g.screen='debrief'; ev.push('land');
  return ev;
}

export function applyEvent(g,choice){
  if(!g.event) return '';
  const kinds=[['hull','credits'],['score','lift'],['credits','hull'],
    ['score','speed'],['credits','ring'],['hull','credits'],
    ['hull','score'],['lift','credits'],['credits','score'],
    ['score','lift'],['score','credits'],['speed','hull']];
  const kind=kinds[g.event.id][choice?1:0]; let text='';
  if(kind==='credits'){ g.credits+=70; text='+70 credits'; }
  if(kind==='score'){ g.score+=120; text='+120 score'; }
  if(kind==='hull'&&g.leg){ g.leg.hull=Math.min(stats(g).hullMax,g.leg.hull+25); text='hull patched +25'; }
  if(kind==='lift'||kind==='ring'||kind==='speed'){
    const free=UPGRADES.find(u=>u.kind===kind&&!g.upgrades.includes(u.id));
    if(free){ g.upgrades.push(free.id); text=`fitted: ${free.name}`; }
    else { g.credits+=60; text='+60 credits'; } }
  g.event=null; return text;
}

export function nextRoute(g){
  g.routeIdx++;
  if(g.routeIdx>=ROUTES.length){ g.screen='win'; return 'win'; }
  g.day=1+Math.floor(g.routeIdx/4); g.screen='map'; return 'map';
}

export function buy(g,kind,id){
  if(kind==='glider'){ const gl=GLIDERS[id];
    if(g.ownedGliders.includes(id)){ g.glider=id; return `Now flying ${gl.name}`; }
    if(g.credits<gl.cost) return 'Not enough credits';
    g.credits-=gl.cost; g.ownedGliders.push(id); g.glider=id;
    return `Bought & flying ${gl.name}`; }
  const u=UPGRADES[id];
  if(g.upgrades.includes(id)) return 'Already fitted';
  if(g.credits<u.cost) return 'Not enough credits';
  g.credits-=u.cost; g.upgrades.push(id); return `Fitted ${u.name}`;
}
export function repair(g){
  if(!g.leg) return 'No leg to repair';
  const missing=Math.round(stats(g).hullMax-g.leg.hull);
  const cost=Math.min(g.credits,missing*2);
  g.credits-=cost; g.leg.hull+=cost/2; g.hullCarry=g.leg.hull;
  return cost?`Repaired for ${cost} credits`:'Hull already sound';
}

// Autopilot used by the headless playtest (and the ?shot= staging): steer to
// the next ring, then the runway; hunt thermals when low; flare on final.
export function autopilot(g){
  const leg=g.leg; if(!leg) return {bank:0,pitch:0,brake:false};
  const dTo=dist(leg,leg.to);
  // Earn altitude first: circle banked inside a thermal until rich again.
  if(dTo>950 && leg.alt<520){
    let best=null,bd=1e9;
    for(const th of leg.thermals){ const d=Math.hypot(leg.x-th.x,leg.y-th.y);
      if(d<bd){bd=d;best=th;} }
    if(best && bd<best.r*0.75 && leg.alt<500)
      return {bank:0.8,pitch:leg.speed<27?-0.3:0.05,brake:false};
    if(leg.alt<250 && best && bd>best.r*0.75){
      const err=angDiff(bearing(leg,best),leg.heading);
      return {bank:clamp(err*0.8,-0.6,0.6),
        pitch:leg.speed<29?-0.32:clamp((430-leg.alt)/300,-0.3,0.4),brake:false};
    }
  }
  let target=leg.to, targetAlt=clamp(dTo*0.11,42,420);
  const next=leg.rings.find(r=>!r.hit);
  if(next && dTo>1400){ const rd=Math.hypot(leg.x-next.x,leg.y-next.y);
    if(rd<1350 && Math.abs(angDiff(bearing(leg,next),leg.heading))<1.05){
      target=next; targetAlt=next.alt; } }
  let want=bearing(leg,target);
  // Detour round named storm fronts on a fixed side, never through them.
  for(const s of leg.storms){ const d=Math.hypot(leg.x-s.x,leg.y-s.y);
    const errS=angDiff(bearing(leg,s),leg.heading);
    if(d<s.r && leg.alt<760) want=bearing(s,leg); // inside: fly straight out
    else if(d<s.r+480 && leg.alt<760 && Math.abs(errS)<1.0)
      want=bearing(leg,s)+(errS>=0?-1.25:1.25); }
  const err=angDiff(want,leg.heading);
  const bank=clamp(err*0.75,-0.58,0.58);
  const desiredSpeed=dTo<900?34:49;
  let pitch=clamp((targetAlt-leg.alt)/300+(leg.speed-desiredSpeed)*0.018,-0.45,0.5);
  if(leg.speed<27) pitch=-0.38;
  if(dTo<750 && leg.alt>135) pitch=-1; // commit to the descent on final                        // dive to buy speed
  const brake=(dTo<1150 && leg.speed>41)||(dTo<650 && leg.speed>33);                 // flare for the runway
  return {bank,pitch,brake};
}
