// WINDWARD POST renderer: chase view over a bright archipelago, every HUD
// element labelled, threats named with distance + counter, score math shown.
// Canvas only, no assets: islands, rings, thermals, storms and the glider
// are all drawn from the simulation state each frame.
import {ISLANDS,ROUTES,GLIDERS,UPGRADES,WEATHERS,RIVALS,CARGO,COUNTS} from './data.js';
import {clamp,deg,dist,bearing,angDiff,stats} from './engine.js';

export const W=1280,H=720;
export let buttons=[];
const F=(s,w=700)=>`${w} ${s}px Georgia,serif`;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function panel(c,x,y,w,h,fill='rgba(6,40,61,0.82)',line='#ffd166'){
  rr(c,x,y,w,h,12);c.fillStyle=fill;c.fill();c.strokeStyle=line;c.lineWidth=2;c.stroke();}
function txt(c,s,x,y,size=16,color='#fff8e7',align='left',w=700){
  c.font=F(size,w);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function btn(c,x,y,w,h,label,action,hot=false){
  rr(c,x,y,w,h,10);c.fillStyle=hot?'#e76f51':'rgba(14,74,99,0.92)';c.fill();
  c.strokeStyle='#ffd166';c.lineWidth=2;c.stroke();
  txt(c,label,x+w/2,y+h/2,Math.min(19,13+label.length*0.12),'#fff8e7','center',800);
  buttons.push({x,y,w,h,action});}
function bar(c,x,y,w,h,frac,color,label){
  rr(c,x,y,w,h,5);c.fillStyle='rgba(0,0,0,0.45)';c.fill();
  rr(c,x,y,Math.max(8,w*clamp(frac,0,1)),h,5);c.fillStyle=color;c.fill();
  if(label)txt(c,label,x+w+8,y+h/2,13,'#fff8e7');}

// Project a world point into the chase view. Returns null behind the glider.
function proj(leg,x,y,alt=0){
  const dx=x-leg.x, dy=y-leg.y;
  const fwd=dx*Math.sin(leg.heading)-dy*Math.cos(leg.heading);
  const right=dx*Math.cos(leg.heading)+dy*Math.sin(leg.heading);
  if(fwd<-260) return null;
  const s=740/(Math.max(fwd,30)+210);
  return {x:W/2+right*s, y:298+(leg.alt-alt)*s*0.52, s, fwd, right};
}
const hash=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};

function drawSky(c,g){
  const leg=g.leg, t=leg?leg.time:0;
  const sky=c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#2e86c8');sky.addColorStop(0.42,'#79c7e3');
  sky.addColorStop(0.62,'#cdeffd');sky.addColorStop(0.66,'#1b7f9e');
  sky.addColorStop(1,'#0a4d6e');c.fillStyle=sky;c.fillRect(0,0,W,H);
  // Sun with rays, top-left, always cheerful.
  const sg=c.createRadialGradient(150,105,8,150,105,150);
  sg.addColorStop(0,'rgba(255,240,180,0.95)');sg.addColorStop(0.25,'rgba(255,209,102,0.55)');
  sg.addColorStop(1,'rgba(255,209,102,0)');c.fillStyle=sg;c.fillRect(0,0,340,300);
  c.fillStyle='#fff3b0';c.beginPath();c.arc(150,105,42,0,7);c.fill();
  c.strokeStyle='rgba(255,209,102,0.8)';c.lineWidth=5;
  for(let i=0;i<12;i++){const a=i/12*6.28+t*0.03;
    c.beginPath();c.moveTo(150+Math.cos(a)*54,105+Math.sin(a)*54);
    c.lineTo(150+Math.cos(a)*76,105+Math.sin(a)*76);c.stroke();}
  // Sea sparkle: moving wave arcs under the horizon.
  c.strokeStyle='rgba(255,255,255,0.35)';c.lineWidth=2;
  for(let i=0;i<46;i++){const y=478+hash(i*3)*225, x=(hash(i*7)*1500+((leg?leg.x*0.05:0)%160)+160)%1500-110;
    const w=26+hash(i)*70;c.beginPath();c.arc(x,y,w,3.35,5.9);c.stroke();}
  // Clouds: billowing clusters drifting past at several depths.
  for(let i=0;i<26;i++){
    const cx=((hash(i*11)*1900 - t*(6+hash(i)*10) - (leg?leg.x*0.03:0))%1900+1900)%1900-300;
    const cy=44+hash(i*13)*300, s=0.55+hash(i*17)*1.25;
    c.fillStyle=`rgba(255,255,255,${0.5+hash(i)*0.4})`;
    for(const [ox,oy,r] of [[0,0,42],[-38,8,30],[38,8,32],[0,-18,30],[-18,-8,26],[20,-10,24]]){
      c.beginPath();c.ellipse(cx+ox*s,cy+oy*s,r*s,r*0.58*s,0,0,7);c.fill();}}
  // Bird flocks: tiny chevrons wheeling over thermals-to-be.
  c.strokeStyle='rgba(20,50,70,0.75)';c.lineWidth=2.4;
  for(let i=0;i<14;i++){const bx=(hash(i*19)*1280+t*22*(1+hash(i)*0.5))%1400-60;
    const by=120+hash(i*23)*230+Math.sin(t*2+i)*7, f=Math.sin(t*9+i*2)*5;
    c.beginPath();c.moveTo(bx-11,by+f);c.quadraticCurveTo(bx,by-6,bx,by);
    c.quadraticCurveTo(bx,by-6,bx+11,by+f);c.stroke();}
}

function drawIsland(c,g,is,leg){
  const p=proj(leg,is.x,is.y,0); if(!p||p.x<-520||p.x>W+520) return;
  const w=is.r*1.35*p.s, h=w*0.30; if(w<7) { // distant speck with a label dot
    c.fillStyle=is.color;c.beginPath();c.ellipse(p.x,p.y,Math.max(4,w),3,0,0,7);c.fill();return;}
  const isTarget=leg.to.id===is.id, isFrom=leg.from.id===is.id;
  // Foam ring + sand + grass + hill, lush and frame-filling when near.
  c.fillStyle='rgba(255,255,255,0.75)';
  c.beginPath();c.ellipse(p.x,p.y,w*0.56,h*0.62,0,0,7);c.fill();
  c.fillStyle='#f6d8a0';c.beginPath();c.ellipse(p.x,p.y,w*0.52,h*0.56,0,0,7);c.fill();
  const gr=c.createLinearGradient(p.x,p.y-h,p.x,p.y+h*0.5);
  gr.addColorStop(0,'#7bc96f');gr.addColorStop(1,'#2e7d4f');
  c.fillStyle=gr;c.beginPath();c.ellipse(p.x,p.y-h*0.14,w*0.46,h*0.5,0,0,7);c.fill();
  c.fillStyle='#3f9e5f';c.beginPath();
  c.moveTo(p.x-w*0.34,p.y-h*0.2);c.quadraticCurveTo(p.x,p.y-h*(0.75+is.peak/160),p.x+w*0.34,p.y-h*0.2);
  c.quadraticCurveTo(p.x,p.y+h*0.08,p.x-w*0.34,p.y-h*0.2);c.fill();
  // Trees, houses, lighthouse: deterministic dressing per island.
  const n=Math.min(26,Math.floor(w/16));
  for(let i=0;i<n;i++){const tx=p.x+(hash(is.id*91+i*7)-0.5)*w*0.8;
    const ty=p.y-h*0.14+(hash(is.id*57+i*11)-0.5)*h*0.55, ts=Math.max(2,w*0.018);
    c.fillStyle=i%5?'#1e6b3c':'#e76f51';
    c.beginPath();c.moveTo(tx,ty-ts*2.4);c.lineTo(tx-ts,ty);c.lineTo(tx+ts,ty);c.closePath();c.fill();}
  for(let i=0;i<Math.min(9,n);i++){const hx=p.x+(hash(is.id*31+i*13)-0.5)*w*0.66;
    const hy=p.y-h*0.05+(hash(is.id*41+i*17)-0.5)*h*0.4, hs=Math.max(3,w*0.026);
    c.fillStyle='#fff3d6';c.fillRect(hx-hs/2,hy-hs/2,hs,hs*0.75);
    c.fillStyle=is.color;c.beginPath();c.moveTo(hx-hs*0.65,hy-hs/2);
    c.lineTo(hx,hy-hs*1.15);c.lineTo(hx+hs*0.65,hy-hs/2);c.closePath();c.fill();}
  if(w>90){const lx=p.x+w*0.3,ly=p.y-h*0.42,lh=w*0.16;
    c.fillStyle='#ffffff';c.fillRect(lx-5,ly-lh,10,lh);
    c.fillStyle='#e63946';c.fillRect(lx-5,ly-lh,10,lh*0.28);c.fillRect(lx-5,ly-lh*0.45,10,lh*0.2);
    c.fillStyle='#ffd166';c.beginPath();c.arc(lx,ly-lh-6,7,0,7);c.fill();}
  // Runway: striped strip at the island's true heading.
  const ra=(is.runway*Math.PI/180)-leg.heading, rl=w*0.72, rw2=Math.max(5,w*0.055);
  c.save();c.translate(p.x,p.y-h*0.1);c.rotate(Math.sin(ra)*0.9);
  c.fillStyle='#4a4e57';rr(c,-rl/2,-rw2/2,rl,rw2,3);c.fill();
  c.fillStyle='#ffffff';for(let i=-4;i<=4;i++)c.fillRect(i*rl/10-2,-1.4,rl/16,2.8);
  c.fillStyle='#ffd166';c.fillRect(-rl/2,-rw2/2,5,rw2);c.fillRect(rl/2-5,-rw2/2,5,rw2);
  c.restore();
  if(w>120||isTarget){
    const label=`${isTarget?'TARGET ':isFrom?'HOME ':''}${is.name} · RWY ${String(is.runway).padStart(3,'0')}°`;
    panel(c,p.x-118,p.y-h-58,236,30,isTarget?'rgba(120,30,20,0.88)':'rgba(6,40,61,0.78)');
    txt(c,label,p.x,p.y-h-43,15,'#fff8e7','center',800);}
}

function drawThermal(c,g,th,leg){
  const p=proj(leg,th.x,th.y,leg.alt); if(!p||p.x<-260||p.x>W+260) return;
  const w=th.r*p.s*0.8; if(w<14) return;
  const top=p.y-300*p.s-90, bot=p.y+190*p.s+40;
  const gr=c.createLinearGradient(0,top,0,bot);
  gr.addColorStop(0,'rgba(255,209,102,0)');gr.addColorStop(0.5,'rgba(255,183,3,0.12)');
  gr.addColorStop(1,'rgba(255,209,102,0)');
  c.fillStyle=gr;c.beginPath();c.ellipse(p.x,(top+bot)/2,w,(bot-top)/2,0,0,7);c.fill();
  c.strokeStyle='rgba(255,183,3,0.55)';c.lineWidth=2.4;
  for(let i=0;i<3;i++){const yy=bot-((leg.time*46+i*90+th.phase*40)%(bot-top));
    c.beginPath();c.ellipse(p.x,yy,w*(0.45+0.18*i),w*0.16,0,0.15,5.6);c.stroke();}
  // Rising leaf motes + circling birds mark the income.
  c.fillStyle='#ffe29a';
  for(let i=0;i<10;i++){const yy=bot-((leg.time*70+i*53+th.phase*90)%(bot-top));
    const xx=p.x+Math.sin(leg.time*2.4+i*2.1)*w*0.7;
    c.beginPath();c.arc(xx,yy,3.2,0,7);c.fill();}
  if(w>60)txt(c,`▲ THERMAL +${th.lift.toFixed(0)} m/s`,p.x,top+16,15,'#7a4a00','center',900);
}
function drawStorm(c,g,s,leg){
  const p=proj(leg,s.x,s.y,leg.alt); if(!p||p.x<-420||p.x>W+420) return null;
  const w=s.r*p.s*1.5; if(w<20) return p;
  const cy=p.y-120*p.s-40;
  for(let i=0;i<9;i++){const ox=(hash(s.r+i*3)-0.5)*w*1.5,oy=(hash(s.r+i*7)-0.5)*w*0.34;
    c.fillStyle=i%2?'rgba(43,45,66,0.92)':'rgba(67,70,96,0.92)';
    c.beginPath();c.ellipse(p.x+ox,cy+oy,w*0.34,w*0.2,0,0,7);c.fill();}
  c.strokeStyle='rgba(160,200,255,0.55)';c.lineWidth=2;
  for(let i=0;i<26;i++){const rx=p.x+(hash(i*3+s.r)-0.5)*w*1.6;
    const ry=cy+w*0.14+((leg.time*260+i*37)%(w*0.75));
    c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-7,ry+20);c.stroke();}
  if(Math.sin(leg.time*2.7+s.r)>0.86){ // lightning fork
    c.strokeStyle='#ffe45e';c.lineWidth=4;c.beginPath();
    let lx=p.x,ly=cy+w*0.12;c.moveTo(lx,ly);
    for(let i=0;i<5;i++){lx+=(hash(i+leg.time)-0.5)*44;ly+=w*0.13;c.lineTo(lx,ly);}c.stroke();}
  return {...p,cy,w};
}
function drawRing(c,ring,leg,next){
  const p=proj(leg,ring.x,ring.y,ring.alt); if(!p) return;
  const r=clamp(105*p.s,9,118);
  c.lineWidth=clamp(13*p.s,3,17);
  c.strokeStyle=ring.hit?'rgba(120,220,150,0.75)':next?'#ffd166':'rgba(255,209,102,0.65)';
  c.beginPath();c.ellipse(p.x,p.y,r,r*0.92,0,0,7);c.stroke();
  c.strokeStyle='rgba(255,255,255,0.85)';c.lineWidth=2.5;
  c.beginPath();c.ellipse(p.x,p.y,r*0.86,r*0.79,0,0,7);c.stroke();
  for(let i=0;i<8;i++){const a=i/8*6.28+leg.time*(next?1.6:0.4);
    c.fillStyle=ring.hit?'#8be0a4':'#ff8c42';
    c.beginPath();c.arc(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*0.92,clamp(6*p.s,2,8),0,7);c.fill();}
  if(r>26)txt(c,ring.hit?'✓':`RING ${ring.id+1}`,p.x,p.y,Math.min(24,r*0.34),'#ffffff','center',900);
}

function drawGlider(c,g){
  const leg=g.leg, cx=W/2, cy=492+Math.sin(leg.time*2.2)*4-leg.pitch*36;
  // Ribbon trail: the path your altitude bought.
  c.strokeStyle='rgba(255,255,255,0.65)';c.lineWidth=3;c.beginPath();
  leg.trail.forEach((tp,i)=>{const p=proj(leg,tp.x,tp.y,tp.alt);
    if(p){const x=clamp(p.x,-100,W+100),y=clamp(p.y,-60,H+60);
      i?c.lineTo(x,y):c.moveTo(x,y);}});c.stroke();
  c.save();c.translate(cx,cy);c.rotate(leg.bank*0.62);
  const flex=Math.sin(leg.time*3)*5+Math.abs(leg.bank)*9;
  // Wings: long sailplane span with striped tips and flex.
  for(const s of [-1,1]){
    const gr=c.createLinearGradient(0,0,s*300,0);
    gr.addColorStop(0,'#fff8e7');gr.addColorStop(0.75,'#ffd9a0');gr.addColorStop(1,'#e76f51');
    c.fillStyle=gr;c.beginPath();
    c.moveTo(s*18,-14);c.quadraticCurveTo(s*180,-34-flex,s*302,-16-flex);
    c.quadraticCurveTo(s*310,-2-flex,s*296,8-flex);
    c.quadraticCurveTo(s*170,16,s*20,18);c.closePath();c.fill();
    c.strokeStyle='#9a5a2e';c.lineWidth=2.4;c.stroke();
    c.fillStyle='#264653';for(let i=1;i<=4;i++)
      c.fillRect(s*(60+i*52)-3,-24-flex*(i/4),6,34);}
  // Fuselage, canopy, pilot, cargo pod, tail.
  const fg=c.createLinearGradient(0,-46,0,66);
  fg.addColorStop(0,'#f4a259');fg.addColorStop(0.55,'#e76f51');fg.addColorStop(1,'#b23a2e');
  c.fillStyle=fg;c.beginPath();c.ellipse(0,8,30,72,0,0,7);c.fill();
  c.strokeStyle='#7a271c';c.lineWidth=2.5;c.stroke();
  c.fillStyle='#bfe9ff';c.beginPath();c.ellipse(0,-26,19,27,0,0,7);c.fill();
  c.strokeStyle='#264653';c.stroke();
  c.fillStyle='#f2c094';c.beginPath();c.arc(0,-30,10,0,7);c.fill(); // pilot head
  c.fillStyle='#264653';c.beginPath();c.arc(0,-36,10.5,3.4,6.1);c.fill(); // cap
  c.fillStyle='#ffd166';c.fillRect(-21,16,42,30); // cargo pod
  c.strokeStyle='#9a6a00';c.strokeRect(-21,16,42,30);
  txt(c,'MAIL',0,31,15,'#6b4a00','center',900);
  for(const s of [-1,1]){c.fillStyle='#264653';c.beginPath();
    c.moveTo(s*8,58);c.lineTo(s*74,86);c.lineTo(s*78,70);c.lineTo(s*12,44);c.closePath();c.fill();}
  c.fillStyle='#e63946';c.beginPath();c.moveTo(-6,52);c.lineTo(0,16);c.lineTo(6,52);c.closePath();c.fill();
  // Scarf streaming in the slipstream.
  c.strokeStyle='#2a9d8f';c.lineWidth=7;c.beginPath();c.moveTo(8,-24);
  c.quadraticCurveTo(44,-8+Math.sin(leg.time*7)*8,86,8+Math.sin(leg.time*7+1)*13);c.stroke();
  c.restore();
  // Soft shadow far below sells the altitude.
  const sh=clamp(leg.alt/900,0.12,0.85);
  c.fillStyle=`rgba(0,30,50,${0.34-sh*0.22})`;
  c.beginPath();c.ellipse(cx+leg.bank*60,cy+128+leg.alt*0.06,190*sh+40,20*sh+6,leg.bank*0.3,0,7);c.fill();
}

function dial(c,x,y,r,label,value,frac,color){
  c.fillStyle='#10222e';c.beginPath();c.arc(x,y,r,0,7);c.fill();
  c.strokeStyle='#ffd166';c.lineWidth=3;c.stroke();
  for(let i=0;i<=10;i++){const a=2.35+i/10*4.71;
    c.strokeStyle=i%5?'#9db8c4':'#ffffff';c.lineWidth=i%5?1.6:2.6;c.beginPath();
    c.moveTo(x+Math.cos(a)*(r-7),y+Math.sin(a)*(r-7));
    c.lineTo(x+Math.cos(a)*(r-13),y+Math.sin(a)*(r-13));c.stroke();}
  const a=2.35+clamp(frac,0,1)*4.71;
  c.strokeStyle=color;c.lineWidth=4;c.beginPath();c.moveTo(x,y);
  c.lineTo(x+Math.cos(a)*(r-15),y+Math.sin(a)*(r-15));c.stroke();
  c.fillStyle='#ffd166';c.beginPath();c.arc(x,y,4.5,0,7);c.fill();
  txt(c,label,x,y+r-9,10,'#9db8c4','center',800);
  txt(c,value,x,y+9,16,'#ffffff','center',900);
}
function drawHUD(c,g,stormInfo){
  const leg=g.leg, st=stats(g), cargo=CARGO[leg.route.cargo];
  const dTo=dist(leg,leg.to), eta=Math.max(0,Math.round(dTo/Math.max(14,leg.speed)));
  // Compass strip: heading you can read at a glance.
  panel(c,W/2-235,12,470,46,'rgba(6,40,61,0.85)');
  const hdg=deg(leg.heading);
  for(let d=-45;d<=45;d+=15){const v=((Math.round((hdg+d)/15)*15)%360+360)%360;
    const x=W/2+(v-hdg>180?v-hdg-360:v-hdg<-180?v-hdg+360:v-hdg)*3.1;
    if(x>W/2-205&&x<W/2+205)txt(c,v%90===0?['N','E','S','W'][v/90]:String(v).padStart(3,'0'),
      x,35,v%90===0?19:13,v%90===0?'#ffd166':'#cfe8f2','center',900);}
  c.fillStyle='#e76f51';c.beginPath();c.moveTo(W/2-8,58);c.lineTo(W/2+8,58);c.lineTo(W/2,44);c.fill();
  txt(c,`HDG ${String(Math.round(hdg)).padStart(3,'0')}°`,W/2+188,35,14,'#ffd166','center',900);
  // Objective panel, top-left: route, cargo, distance, score math.
  panel(c,14,12,352,150);
  txt(c,`ROUTE ${leg.route.id+1}/36 · CHAPTER ${leg.route.chapter}`,28,34,16,'#ffd166');
  txt(c,`${leg.from.name} → ${leg.to.name}`,28,58,19,'#ffffff','left',900);
  txt(c,`${cargo.icon} ${cargo.name} · pay ${leg.route.pay+cargo.pay}c`,28,82,15,'#cfe8f2');
  txt(c,`TARGET ${Math.round(dTo)} m · ETA ${eta}s · rings ${leg.ringsHit}/${leg.rings.length}`,28,104,15,'#cfe8f2');
  txt(c,`SCORE ${g.score+leg.scoreLeg} = banked ${g.score} + rings ${leg.scoreLeg} (chain ×${Math.max(1,leg.chain)})`,28,128,13.5,'#ffe29a');
  bar(c,28,142,300,11,leg.myProg,'#2a9d8f',`${Math.round(leg.myProg*100)}%`);
  // Weather + wind, named like a character.
  panel(c,14,170,352,58,'rgba(6,40,61,0.78)');
  txt(c,`${leg.weather.name} · wind ${leg.weather.wind} m/s from ${leg.weather.dir}°`,28,190,15,'#ffffff','left',800);
  txt(c,leg.weather.blurb,28,212,13,'#cfe8f2');
  // Rival race ladder: who is beating you to the runway.
  panel(c,14,236,352,130,'rgba(6,40,61,0.72)');
  txt(c,'RIVAL POST PILOTS — first to land banks the bonus',28,254,13,'#ffd166');
  const sorted=[...leg.rivals].sort((a,b)=>b.prog-a.prog).slice(0,4);
  sorted.forEach((rv,i)=>{txt(c,`${i+1}. ${rv.name}`,28,278+i*19,13.5,'#ffffff');
    bar(c,205,272+i*19,105,9,rv.prog,rv.prog>leg.myProg?'#e76f51':'#43aa8b');});
  txt(c,`YOU ${Math.round(leg.myProg*100)}% · place bonus up to 162c`,28,278+4*19,13,'#ffe29a');
  // Minimap, top-right: archipelago, lane, thermals, storms, you.
  panel(c,W-264,12,250,212);
  txt(c,'ARCHIPELAGO CHART',W-139,32,14,'#ffd166','center',900);
  const mx=x=>W-139+x/28, my=y=>128+y/28;
  c.strokeStyle='rgba(255,209,102,0.8)';c.lineWidth=2;c.setLineDash([6,5]);
  c.beginPath();c.moveTo(mx(leg.from.x),my(leg.from.y));c.lineTo(mx(leg.to.x),my(leg.to.y));c.stroke();
  c.setLineDash([]);
  for(const is of g.islands){c.fillStyle=is.color;c.beginPath();
    c.arc(mx(is.x),my(is.y),is.id===leg.to.id?6:3.4,0,7);c.fill();
    if(is.id===leg.to.id)txt(c,'TARGET',mx(is.x)+13,my(is.y),13);}
  c.fillStyle='#ffb703';for(const th of leg.thermals){c.beginPath();c.arc(mx(th.x),my(th.y),3,0,7);c.fill();}
  c.fillStyle='#5a5e7a';for(const s of leg.storms){c.beginPath();c.arc(mx(s.x),my(s.y),7,0,7);c.fill();}
  c.save();c.translate(mx(leg.x),my(leg.y));c.rotate(leg.heading);
  c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,-9);c.lineTo(6,7);c.lineTo(-6,7);c.closePath();c.fill();c.restore();
  txt(c,'▲ thermal  storm  TARGET runway',W-139,208,12,'#cfe8f2','center');
  // Threat callout: named storm, distance, and the counter that beats it.
  if(stormInfo){const {s,d,p}=stormInfo;
    panel(c,W-430,236,416,74,'rgba(90,18,24,0.9)','#ff8c42');
    txt(c,`${s.name.toUpperCase()} ${Math.round(d)} m — TURBULENCE`,W-414,258,15,'#ffd9a0','left',900);
    txt(c,'COUNTER: climb above 760 m in a thermal, or detour round it',W-414,282,14,'#ffffff');
    if(p){c.strokeStyle='#ff8c42';c.lineWidth=2.5;c.setLineDash([7,6]);
      c.beginPath();c.moveTo(W-222,310);c.lineTo(clamp(p.x,40,W-40),clamp(p.cy||p.y,80,560));c.stroke();c.setLineDash([]);}}
  // Centre banners: thermal income, stall, landing guidance, messages.
  if(leg.inThermal){panel(c,W/2-250,66,500,40,'rgba(122,74,0,0.9)','#ffb703');
    txt(c,`▲ THERMAL INCOME ${leg.vario>=0?'+':''}${leg.vario.toFixed(1)} m/s — BANK HARD TO CLIMB FASTER`,W/2,86,16,'#fff3d6','center',900);}
  else if(leg.stall){panel(c,W/2-220,66,440,40,'rgba(120,20,20,0.92)','#ff6b6b');
    txt(c,'⚠ STALL — DIVE (↓) TO BUY SPEED BACK',W/2,86,17,'#ffffff','center',900);}
  else if(leg.canLand){panel(c,W/2-270,66,540,40,'rgba(18,90,50,0.92)','#8be0a4');
    txt(c,`FINAL: align RWY ${String(leg.to.runway).padStart(3,'0')}° · under 46 m/s · SPACE to flare`,W/2,86,15.5,'#eaffef','center',900);}
  if(leg.msgT>0)txt(c,leg.msg,W/2,128,21,'#ffffff','center',900);
  // Cockpit instrument panel: lit dials, horizon ball, hull + cargo.
  const py=596;panel(c,150,py,980,112,'rgba(24,32,40,0.94)','#8a5a2e');
  txt(c,'— COCKPIT · NO ENGINE, ONLY WEATHER —',W/2,py+16,13,'#ffd166','center',900);
  dial(c,270,py+62,40,'ALT m',String(Math.round(leg.alt)),leg.alt/1000,'#8be0a4');
  dial(c,415,py+62,40,'SPEED m/s',String(Math.round(leg.speed)),leg.speed/80,'#ffd166');
  dial(c,560,py+62,40,'VARIO m/s',(leg.vario>=0?'+':'')+leg.vario.toFixed(1),(leg.vario+8)/20,leg.vario>=0?'#8be0a4':'#ff8c42');
  // Artificial horizon.
  c.save();c.beginPath();c.arc(705,py+62,40,0,7);c.clip();
  c.translate(705,py+62);c.rotate(-leg.bank*0.8);
  c.fillStyle='#79c7e3';c.fillRect(-60,-70+leg.pitch*46,120,70);
  c.fillStyle='#8a5a2e';c.fillRect(-60,leg.pitch*46,120,70);c.restore();
  c.strokeStyle='#ffd166';c.lineWidth=3;c.beginPath();c.arc(705,py+62,40,0,7);c.stroke();
  c.strokeStyle='#ffffff';c.lineWidth=3.4;c.beginPath();
  c.moveTo(675,py+62);c.lineTo(695,py+62);c.moveTo(715,py+62);c.lineTo(735,py+62);c.stroke();
  txt(c,'HORIZON',705,py+92,11,'#9db8c4','center',800);
  txt(c,`HULL ${Math.max(0,Math.round(leg.hull))}/${st.hullMax}`,800,py+38,14,'#ffffff','left',800);
  bar(c,800,py+50,180,13,leg.hull/st.hullMax,leg.hull>st.hullMax*0.35?'#43aa8b':'#e63946');
  txt(c,`${g.credits}c · ${st.glider.name}`,800,py+80,14,'#ffe29a','left',800);
  txt(c,`sink ${st.sink.toFixed(2)} m/s · lift ×${st.lift.toFixed(2)}`,800,py+98,12,'#9db8c4');
  txt(c,'bank ←→ · climb ↑ · dive ↓ · SPACE flare · H help',W/2,py+104,11.5,'rgba(255,248,231,0.75)','center');
}

function drawScene(c,g){
  drawSky(c,g); const leg=g.leg; if(!leg) return null;
  const objs=[];
  for(const is of g.islands)objs.push({k:'is',o:is,f:dist(leg,is)});
  for(const th of leg.thermals)objs.push({k:'th',o:th,f:dist(leg,th)});
  for(const s of leg.storms)objs.push({k:'st',o:s,f:dist(leg,s)});
  objs.sort((a,b)=>b.f-a.f);
  let stormInfo=null;
  for(const {k,o,f} of objs){
    if(k==='is')drawIsland(c,g,o,leg);
    else if(k==='th')drawThermal(c,g,o,leg);
    else {const p=drawStorm(c,g,o,leg);
      if(f<2100&&(!stormInfo||f<stormInfo.d))stormInfo={s:o,d:f,p};}}
  const next=leg.rings.find(r=>!r.hit);
  [...leg.rings].sort((a,b)=>dist(leg,b)-dist(leg,a))
    .forEach(r=>drawRing(c,r,leg,r===next));
  // Target arrow when the runway is off-screen.
  const tp=proj(leg,leg.to.x,leg.to.y,0);
  if(!tp||tp.x<60||tp.x>W-60){const err=angDiff(bearing(leg,leg.to),leg.heading);
    const ax=clamp(W/2+Math.sin(err)*520,70,W-70);
    c.save();c.translate(ax,190);c.rotate(err);
    c.fillStyle='#e63946';c.beginPath();c.moveTo(0,-26);c.lineTo(17,16);c.lineTo(-17,16);c.closePath();c.fill();c.restore();
    txt(c,`TARGET ${leg.to.name} ${Math.round(dist(leg,leg.to))} m`,ax,232,15,'#ffffff','center',900);}
  drawGlider(c,g);
  return stormInfo;
}

function overlay(c,alpha=0.45){c.fillStyle=`rgba(4,26,40,${alpha})`;c.fillRect(0,0,W,H);}
function bigTitle(c,g){
  overlay(c,0.28);
  panel(c,190,86,900,470,'rgba(6,40,61,0.88)');
  txt(c,'WINDWARD POST MAIL',W/2,140,58,'#ffd166','center',900);
  txt(c,'NO ENGINE — ALTITUDE IS CURRENCY, THERMALS ARE INCOME',W/2,188,23,'#ffffff','center',900);
  txt(c,'Dive to buy speed. Bank in a thermal to climb. Land the mail.',W/2,222,19,'#cfe8f2','center');
  const lines=[`${COUNTS.islands} islands · ${COUNTS.routes} mail routes · ${COUNTS.gliders} gliders · ${COUNTS.upgrades} upgrades`,
    `${COUNTS.weathers} named weather fronts · ${COUNTS.rivals} rival pilots · ${COUNTS.events} harbour events`,
    'Thread rings for chain score, outrun the rival post, dodge named storms,',
    'and grease the landing on the target runway — low, slow, aligned.'];
  lines.forEach((s,i)=>txt(c,s,W/2,262+i*30,18,'#ffe29a','center',700));
  txt(c,`Best score ${g.meta?.best||0} · campaigns won ${g.meta?.wins||0} · daily seed ${g.seed}`,W/2,398,15,'#9db8c4','center');
  btn(c,W/2-300,430,280,58,'▶  FLY ROUTE 1','start',true);
  btn(c,W/2+20,430,280,58,' MAP & HANGAR','map');
  btn(c,W/2-140,500,280,44,'?  HOW TO FLY (H)','help');
}
function drawMap(c,g){
  overlay(c,0.72); panel(c,36,28,1208,664,'rgba(6,40,61,0.96)');
  const route=ROUTES[g.routeIdx], from=g.islands[route.from], to=g.islands[route.to];
  txt(c,'ARCHIPELAGO CHART & HANGAR',70,62,28,'#ffd166','left',900);
  txt(c,`${g.credits} credits · score ${g.score} · route ${g.routeIdx+1}/36 · day ${g.day}`,1210,62,17,'#ffe29a','right',800);
  // Chart with every island named.
  panel(c,60,88,560,430,'rgba(10,77,110,0.9)');
  const mx=x=>340+x/13, my=y=>303+y/13;
  c.strokeStyle='rgba(255,209,102,0.9)';c.lineWidth=3;c.setLineDash([8,6]);
  c.beginPath();c.moveTo(mx(from.x),my(from.y));c.lineTo(mx(to.x),my(to.y));c.stroke();c.setLineDash([]);
  for(const is of g.islands){const x=mx(is.x),y=my(is.y);
    c.fillStyle=is.color;c.beginPath();c.ellipse(x,y,22,13,0,0,7);c.fill();
    c.fillStyle='#2e7d4f';c.beginPath();c.ellipse(x,y-4,15,9,0,0,7);c.fill();
    txt(c,is.name,x,y+20,10.5,'#ffffff','center',700);}
  txt(c,`NEXT: ${route.name}`,340,492,16,'#ffffff','center',900);
  txt(c,`${CARGO[route.cargo].icon} ${CARGO[route.cargo].name} · ${route.rings} rings · ${route.storms} storm front(s) · pay ${route.pay+CARGO[route.cargo].pay}c`,340,514,14,'#cfe8f2','center');
  // Hangar: 8 gliders with true stats.
  txt(c,'GLIDERS (click to buy / fly)',660,104,17,'#ffd166','left',900);
  GLIDERS.forEach((gl,i)=>{const y=124+i*46, owned=g.ownedGliders.includes(i);
    btn(c,660,y,548,40,`${g.glider===i?'▶ ':''}${gl.name} · cruise ${gl.cruise} · sink ${gl.sink} · hull ${gl.hull} · ${owned?'owned':gl.cost+'c'}`,
      'glider:'+i,g.glider===i);});
  // Upgrades: all 18, fitted state visible.
  txt(c,'UPGRADES',660,508,17,'#ffd166','left',900);
  UPGRADES.forEach((u,i)=>{const x=660+(i%3)*186,y=528+Math.floor(i/3)*26;
    const fitted=g.upgrades.includes(i);
    txt(c,`${fitted?'✓':'·'} ${u.name} ${fitted?'':u.cost+'c'}`,x,y,11.5,fitted?'#8be0a4':'#cfe8f2');});
  UPGRADES.forEach((u,i)=>{const x=660+(i%3)*186,y=528+Math.floor(i/3)*26;
    buttons.push({x:x-4,y:y-12,w:182,h:24,action:'upgrade:'+i});});
  btn(c,60,540,340,58,`▶ LAUNCH ROUTE ${g.routeIdx+1}`,'launch',true);
  btn(c,420,540,200,58,'REPAIR HULL','repair');
  if(g.message)txt(c,g.message,640,626,17,'#ffe29a','center',800);
  txt(c,'Earn credits landing mail. Better wings sink slower and climb faster.',340,626,14,'#9db8c4','center');
}
function drawDebrief(c,g){
  const d=g.debrief; overlay(c,0.5);
  panel(c,300,90,680,520,'rgba(6,40,61,0.95)');
  txt(c,'MAIL DELIVERED!',W/2,140,38,'#8be0a4','center',900);
  txt(c,`${d.route.name}`,W/2,182,19,'#ffffff','center',800);
  const rows=[[`Cargo pay (${d.cargo.icon} ${d.cargo.name})`,`${d.pay}c`],
    [`◎ Rings ${d.rings}/${d.ringsTotal} · chain ×${Math.max(1,d.chain)}`,`+${d.ringScore}`],
    [`Smooth landing`,`+${d.smooth}`],
    [`Rival race: place ${d.place} of 10`,`+${d.placeBonus}c`],
    [`Flight time`,`${Math.round(d.time)}s`],[`Hull remaining`,`${d.hullPct}%`],
    [`LEG TOTAL`,`${d.total}`],[`Credits now`,`${g.credits}c`]];
  rows.forEach(([a,b],i)=>{txt(c,a,360,218+i*32,17,'#cfe8f2');
    txt(c,b,920,218+i*32,17,'#ffe29a','right',900);});
  if(g.event){panel(c,340,522-58,600,64,'rgba(122,74,0,0.9)','#ffb703');
    txt(c,`${g.event.text}`,W/2,486,16,'#fff3d6','center',800);
    btn(c,350,498,280,40,g.event.a,'event:0');btn(c,650,498,280,40,g.event.b,'event:1');}
  else btn(c,W/2-190,540,380,54,g.routeIdx>=35?'FINISH CAMPAIGN':'NEXT ROUTE →','next',true);
}
function drawEnd(c,g,won){
  overlay(c,won?0.35:0.62);
  panel(c,290,130,700,440,won?'rgba(18,70,44,0.94)':'rgba(70,18,24,0.94)',won?'#8be0a4':'#ff8c42');
  txt(c,won?'POSTMASTER OF THE ARCHIPELAGO!':'GLIDER WRECKED',W/2,200,36,won?'#ffe29a':'#ffd9a0','center',900);
  txt(c,won?'All 36 routes flown on weather alone. No engine. No excuses.'
           :'The sea keeps the mail this time. The thermals forgive you.',W/2,248,18,'#ffffff','center');
  const rows=[['Routes delivered',`${g.legsDone}/36`],['Final score',String(g.score)],
    ['Credits',`${g.credits}c`],['Best ring chain',`×${Math.max(1,g.bestChain)}`],
    ['Glider',GLIDERS[g.glider].name],['Upgrades fitted',`${g.upgrades.length}/18`]];
  rows.forEach(([a,b],i)=>{txt(c,a,420,300+i*36,17,'#cfe8f2');
    txt(c,b,860,300+i*36,17,'#ffe29a','right',900);});
  btn(c,W/2-190,500,380,54,' FLY A NEW CAMPAIGN','restart',true);
}
function drawHelp(c){
  overlay(c,0.66);panel(c,250,70,780,580,'rgba(6,40,61,0.97)');
  txt(c,'? HOW TO FLY — THE ONE RULE',W/2,112,28,'#ffd166','center',900);
  const lines=['NO ENGINE. Altitude is currency, thermals are income.',
    '','← → or A/D — bank (turn). Banking inside a ▲ thermal climbs faster.',
    '↑ / W — climb: spends speed.   ↓ / S — dive: buys speed back.',
    'SPACE — flare: bleed speed for landing. Too slow = STALL.',
    '','◎ Thread the numbered rings in order for chain-multiplied score.',
    'Named storm fronts wear your hull — climb above 760 m or detour.',
    'Nine rival pilots race each leg; land first for the place bonus.',
    'Land on the TARGET runway: low, under 46 m/s, aligned with its heading.',
    '','M — chart & hangar (8 gliders, 18 upgrades) between routes.',
    'P — pause · H — this help · mouse/touch buttons work too.',
    '','Deliver all 36 routes across 24 islands to win the campaign.'];
  lines.forEach((s,i)=>txt(c,s,W/2,152+i*31,17.5,'#ffffff','center',700));
  btn(c,W/2-130,592,260,44,'CLOSE (H)','help');
}

export function draw(c,g){
  buttons=[];
  const stormInfo=drawScene(c,g);
  if(g.screen==='fly'&&g.leg)drawHUD(c,g,stormInfo);
  if(g.screen==='title')bigTitle(c,g);
  if(g.screen==='map')drawMap(c,g);
  if(g.screen==='debrief'&&g.debrief)drawDebrief(c,g);
  if(g.screen==='win')drawEnd(c,g,true);
  if(g.screen==='lose')drawEnd(c,g,false);
  if(g.help)drawHelp(c);
  if(g.paused&&g.screen==='fly'){overlay(c,0.45);
    txt(c,'PAUSED — P to resume',W/2,H/2,40,'#ffffff','center',900);}
  return buttons;
}
