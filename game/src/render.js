// WINDWARD POST renderer v3: bright golden-hour chase view, one hero
// glider, rival gliders in-scene, a glowing ring chain, a storm wall at
// the frame edge — and a three-chip HUD that stays out of the way.
// Canvas only, no assets: everything is drawn from simulation state.
// Design rule: every frame must read at thumbnail size. Labels only where
// they earn it (target island, next ring, named storm when close).
import {ISLANDS,ROUTES,GLIDERS,UPGRADES,WEATHERS,RIVALS,CARGO,COUNTS} from './data.js';
import {clamp,deg,dist,bearing,angDiff,stats} from './engine.js';

export const W=1280,H=720;
export let buttons=[];
const F=(s,w=700)=>`${w} ${s}px Georgia,serif`;
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function chip(c,x,y,w,h,fill='rgba(8,32,48,0.78)',line='rgba(255,209,102,0.55)'){
  rr(c,x,y,w,h,14);c.fillStyle=fill;c.fill();c.strokeStyle=line;c.lineWidth=1.6;c.stroke();}
function txt(c,s,x,y,size=16,color='#fff8e7',align='left',w=700){
  c.font=F(size,w);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function shadowTxt(c,s,x,y,size,color,align='center',w=900){
  c.save();c.shadowColor='rgba(0,20,40,0.65)';c.shadowBlur=10;c.shadowOffsetY=3;
  txt(c,s,x,y,size,color,align,w);c.restore();}
function btn(c,x,y,w,h,label,action,hot=false){
  rr(c,x,y,w,h,14);c.fillStyle=hot?'#e76f51':'rgba(10,52,74,0.9)';c.fill();
  c.strokeStyle='#ffd166';c.lineWidth=2;c.stroke();
  txt(c,label,x+w/2,y+h/2,19,'#fff8e7','center',900);
  buttons.push({x,y,w,h,action});}
function bar(c,x,y,w,h,frac,color){
  rr(c,x,y,w,h,h/2);c.fillStyle='rgba(0,0,0,0.45)';c.fill();
  if(frac>0.01){rr(c,x,y,Math.max(h,w*clamp(frac,0,1)),h,h/2);c.fillStyle=color;c.fill();}}

// Project a world point into the chase view. Returns null behind the glider.
function proj(leg,x,y,alt=0){
  const dx=x-leg.x, dy=y-leg.y;
  const fwd=dx*Math.sin(leg.heading)-dy*Math.cos(leg.heading);
  const right=dx*Math.cos(leg.heading)+dy*Math.sin(leg.heading);
  if(fwd<-300) return null;
  const s=800/(Math.max(fwd,40)+250);
  return {x:W/2+right*s, y:272+(leg.alt-alt)*s*0.5, s, fwd, right};
}
const hash=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};

function drawSky(c,g){
  const leg=g.leg, t=leg?leg.time:0;
  // Golden hour: indigo zenith -> amber horizon -> deep teal sea.
  const sky=c.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#2f6d9e');sky.addColorStop(0.3,'#6fb3d6');
  sky.addColorStop(0.47,'#bfe3ea');sky.addColorStop(0.55,'#ffd98a');
  sky.addColorStop(0.585,'#ffb26b');sky.addColorStop(0.6,'#17708f');
  sky.addColorStop(1,'#0b4566');c.fillStyle=sky;c.fillRect(0,0,W,H);
  // Low sun, left of centre, big soft glow — the drama anchor.
  const sx=330,sy=382;
  const sg=c.createRadialGradient(sx,sy,10,sx,sy,360);
  sg.addColorStop(0,'rgba(255,236,170,0.95)');sg.addColorStop(0.18,'rgba(255,196,96,0.55)');
  sg.addColorStop(0.55,'rgba(247,160,80,0.16)');sg.addColorStop(1,'rgba(247,160,80,0)');
  c.fillStyle=sg;c.fillRect(0,0,W,H);
  c.fillStyle='#fff3c4';c.beginPath();c.arc(sx,sy,36,0,7);c.fill();
  // Sun glitter path on the sea.
  for(let i=0;i<60;i++){const y=440+hash(i*3)*268, spread=40+(y-440)*0.55;
    const x=sx+(hash(i*7)-0.5)*spread*2+Math.sin(t*1.6+i)*7, w=14+hash(i)*54;
    c.strokeStyle=`rgba(255,214,130,${0.5-hash(i*5)*0.3})`;c.lineWidth=2.4;
    c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x+w/2,y);c.stroke();}
  // Sparse sea sparkle elsewhere.
  c.strokeStyle='rgba(190,230,240,0.28)';c.lineWidth=2;
  for(let i=0;i<26;i++){const y=452+hash(i*11)*250,x=hash(i*13)*1400-60,w=22+hash(i)*48;
    c.beginPath();c.arc(x,y,w,3.4,5.85);c.stroke();}
  // Distant island silhouettes on the horizon (parallax depth).
  c.fillStyle='rgba(23,58,84,0.34)';
  for(let i=0;i<7;i++){const x=((hash(i*17)*1700-(leg?leg.x*0.012:0))%1700+1700)%1700-210;
    const w=130+hash(i*19)*230,h=16+hash(i*23)*30;
    c.beginPath();c.moveTo(x-w/2,432);c.quadraticCurveTo(x,432-h*2,x+w/2,432);c.closePath();c.fill();}
  // Warm-lit clouds, few and large, drifting slowly.
  for(let i=0;i<8;i++){
    const cx=((hash(i*29)*1900-t*(5+hash(i)*7)-(leg?leg.x*0.02:0))%1900+1900)%1900-310;
    const cy=42+hash(i*31)*175,s=0.7+hash(i*37)*1.1;
    for(const [ox,oy,r] of [[0,0,46],[-42,9,32],[42,9,34],[0,-20,32]]){
      c.fillStyle='rgba(255,225,190,0.5)';
      c.beginPath();c.ellipse(cx+ox*s,cy+oy*s+7*s,r*s,r*0.5*s,0,0,7);c.fill();
      c.fillStyle=`rgba(255,252,246,${0.72+hash(i)*0.2})`;
      c.beginPath();c.ellipse(cx+ox*s,cy+oy*s,r*s,r*0.54*s,0,0,7);c.fill();}}
  // A few birds, small.
  c.strokeStyle='rgba(16,42,62,0.8)';c.lineWidth=2.4;
  for(let i=0;i<5;i++){const bx=(hash(i*41)*1280+t*20*(1+hash(i)*0.4))%1400-60;
    const by=110+hash(i*43)*190+Math.sin(t*2+i)*6,f=Math.sin(t*9+i*2)*5;
    c.beginPath();c.moveTo(bx-11,by+f);c.quadraticCurveTo(bx,by-6,bx,by);
    c.quadraticCurveTo(bx,by-6,bx+11,by+f);c.stroke();}
}

function drawIsland(c,g,is,leg){
  const p=proj(leg,is.x,is.y,0); if(!p||p.x<-560||p.x>W+560) return;
  if(leg.to.id!==is.id&&p.fwd<420) return; // foreground islands never block the frame
  const w=Math.min(is.r*1.18*p.s,460), h=w*0.3; if(w<10){
    c.fillStyle='rgba(20,70,60,0.8)';c.beginPath();c.ellipse(p.x,p.y,Math.max(5,w),3.4,0,0,7);c.fill();return;}
  const isTarget=leg.to.id===is.id;
  // Foam, sand, grass with a shaded (dark) east flank for depth.
  c.fillStyle='rgba(255,255,255,0.8)';
  c.beginPath();c.ellipse(p.x,p.y,w*0.57,h*0.64,0,0,7);c.fill();
  c.fillStyle='#f2cf96';c.beginPath();c.ellipse(p.x,p.y,w*0.53,h*0.58,0,0,7);c.fill();
  const gr=c.createLinearGradient(p.x-w*0.46,p.y-h*0.6,p.x+w*0.46,p.y+h*0.4);
  gr.addColorStop(0,'#8fce6a');gr.addColorStop(0.55,'#4da35c');gr.addColorStop(1,'#1f5c3d');
  c.fillStyle=gr;c.beginPath();c.ellipse(p.x,p.y-h*0.15,w*0.46,h*0.52,0,0,7);c.fill();
  // Peak with sunlit west face / shadow east face.
  const peakY=p.y-h*(0.5+is.peak/260);
  c.fillStyle='#57a863';c.beginPath();
  c.moveTo(p.x-w*0.33,p.y-h*0.18);c.quadraticCurveTo(p.x-w*0.08,peakY,p.x,peakY);
  c.lineTo(p.x,p.y+h*0.05);c.quadraticCurveTo(p.x-w*0.2,p.y+h*0.02,p.x-w*0.33,p.y-h*0.18);c.fill();
  c.fillStyle='#27694a';c.beginPath();
  c.moveTo(p.x,peakY);c.quadraticCurveTo(p.x+w*0.1,peakY,p.x+w*0.33,p.y-h*0.18);
  c.quadraticCurveTo(p.x+w*0.18,p.y+h*0.05,p.x,p.y+h*0.05);c.closePath();c.fill();
  // Trees + houses, only when big enough to read as texture.
  if(w>150){const n=Math.min(22,Math.floor(w/22));
    for(let i=0;i<n;i++){const tx=p.x+(hash(is.id*91+i*7)-0.5)*w*0.78;
      const ty=p.y-h*0.16+(hash(is.id*57+i*11)-0.5)*h*0.5,ts=Math.max(2.4,w*0.02);
      c.fillStyle=i%6?'#175c34':'#e76f51';c.beginPath();
      c.moveTo(tx,ty-ts*2.6);c.lineTo(tx-ts,ty);c.lineTo(tx+ts,ty);c.closePath();c.fill();}
    for(let i=0;i<Math.min(8,n);i++){const hx=p.x+(hash(is.id*31+i*13)-0.5)*w*0.6;
      const hy=p.y-h*0.04+(hash(is.id*41+i*17)-0.5)*h*0.36,hs=Math.max(3.4,w*0.03);
      c.fillStyle='#fff3d6';c.fillRect(hx-hs/2,hy-hs/2,hs,hs*0.75);
      c.fillStyle=is.color;c.beginPath();c.moveTo(hx-hs*0.65,hy-hs/2);
      c.lineTo(hx,hy-hs*1.15);c.lineTo(hx+hs*0.65,hy-hs/2);c.closePath();c.fill();}}
  if(w>300){const lx=p.x+w*0.31,ly=p.y-h*0.4,lh=w*0.17; // lighthouse
    c.fillStyle='#ffffff';c.fillRect(lx-5.5,ly-lh,11,lh);
    c.fillStyle='#e63946';c.fillRect(lx-5.5,ly-lh,11,lh*0.28);c.fillRect(lx-5.5,ly-lh*0.45,11,lh*0.2);
    c.fillStyle='#ffd166';c.beginPath();c.arc(lx,ly-lh-7,7.5,0,7);c.fill();}
  // Runway strip (glows on the target island).
  const ra=(is.runway*Math.PI/180)-leg.heading, rl=w*0.58, rw2=Math.max(4.5,w*0.05);
  if(isTarget||w>270){
  c.save();c.translate(p.x,p.y-h*0.08);c.rotate(Math.sin(ra)*0.55);
  if(isTarget){c.shadowColor='#ffd166';c.shadowBlur=18;}
  c.fillStyle='#3d4149';rr(c,-rl/2,-rw2/2,rl,rw2,3);c.fill();c.shadowBlur=0;
  c.fillStyle='#ffffff';for(let i=-4;i<=4;i++)c.fillRect(i*rl/10-2,-1.4,rl/16,2.8);
  c.fillStyle='#ffd166';c.fillRect(-rl/2,-rw2/2,5,rw2);c.fillRect(rl/2-5,-rw2/2,5,rw2);
  c.restore();}
  // ONLY the target island gets a label — one chip, no clutter.
  if(isTarget&&w>60&&g.screen==='fly'){
    const label=`▼ ${is.name} · RWY ${String(is.runway).padStart(3,'0')}°`;
    c.font=F(16,900);const lw=c.measureText(label).width+34;
    chip(c,p.x-lw/2,peakY-46,lw,32,'rgba(122,32,20,0.9)','#ffb703');
    txt(c,label,p.x,peakY-29,16,'#fff3d6','center',900);}
}

function drawThermal(c,g,th,leg){
  const p=proj(leg,th.x,th.y,leg.alt); if(!p||p.x<-300||p.x>W+300) return;
  const w=th.r*p.s*0.46; if(w<16) return;
  const top=p.y-230*p.s-70, bot=p.y+150*p.s+40;
  const gr=c.createLinearGradient(0,top,0,bot);
  gr.addColorStop(0,'rgba(255,209,102,0)');gr.addColorStop(0.5,'rgba(255,183,3,0.34)');
  gr.addColorStop(1,'rgba(255,209,102,0)');
  c.fillStyle=gr;c.beginPath();c.ellipse(p.x,(top+bot)/2,w,(bot-top)/2,0,0,7);c.fill();
  c.strokeStyle='rgba(255,170,0,0.65)';c.lineWidth=3;
  for(let i=0;i<2;i++){const yy=bot-((leg.time*52+i*100+th.phase*40)%(bot-top));
    c.beginPath();c.ellipse(p.x,yy,w*(0.45+0.18*i),w*0.15,0,0.15,5.6);c.stroke();}
  c.fillStyle='#ffe29a';
  for(let i=0;i<5;i++){const yy=bot-((leg.time*78+i*71+th.phase*90)%(bot-top));
    const xx=p.x+Math.sin(leg.time*2.4+i*2.1)*w*0.7;
    c.beginPath();c.arc(xx,yy,3.4,0,7);c.fill();}
  // No text label: the golden column IS the label. Rising chevrons when close.
  if(w>90)for(let i=0;i<3;i++){const yy=bot-130-((leg.time*60+i*((bot-top-160)/3))%(bot-top-160));
    shadowTxt(c,'▲',p.x,yy,30,'#ffb703');}
}
function drawStorm(c,g,s,leg){
  const p=proj(leg,s.x,s.y,leg.alt); if(!p||p.x<-520||p.x>W+520) return null;
  const w=s.r*p.s*1.3; if(w<26) return p;
  const cy=p.y-90*p.s-34;
  // A dark WALL: stacked billows from horizon to high sky, flat dark base.
  const billows=[[-0.72,0.1],[-0.42,-0.14],[-0.1,-0.22],[0.24,-0.16],[0.56,-0.05],[0.8,0.12],
    [-0.55,0.24],[-0.18,0.16],[0.2,0.2],[0.58,0.26],[0,-0.02],[0.38,0.02]];
  billows.forEach(([bx,by],i)=>{
    c.fillStyle=i%2?'rgba(46,53,82,0.95)':'rgba(66,74,108,0.95)';
    c.beginPath();c.ellipse(p.x+bx*w,cy+by*w,w*0.34,w*0.21,0,0,7);c.fill();});
  c.fillStyle='rgba(45,52,80,0.9)';
  c.beginPath();c.ellipse(p.x,cy+w*0.2,w*0.92,w*0.2,0,0,7);c.fill();
  // Rain curtain under the wall.
  const rg=c.createLinearGradient(0,cy+w*0.2,0,cy+w*0.95);
  rg.addColorStop(0,'rgba(90,110,150,0.4)');rg.addColorStop(1,'rgba(90,110,150,0.02)');
  c.fillStyle=rg;c.beginPath();
  c.moveTo(p.x-w*0.85,cy+w*0.22);c.lineTo(p.x+w*0.85,cy+w*0.22);
  c.lineTo(p.x+w*0.7,cy+w*0.95);c.lineTo(p.x-w*0.98,cy+w*0.95);c.closePath();c.fill();
  c.strokeStyle='rgba(170,205,255,0.5)';c.lineWidth=2;
  for(let i=0;i<18;i++){const rx=p.x+(hash(i*3+s.r)-0.5)*w*1.65;
    const ry=cy+w*0.24+((leg.time*300+i*37)%(w*0.68));
    c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-8,ry+22);c.stroke();}
  if(Math.sin(leg.time*2.7+s.r)>0.82){ // lightning fork
    c.save();c.shadowColor='#ffe45e';c.shadowBlur=16;
    c.strokeStyle='#ffe45e';c.lineWidth=4.5;c.beginPath();
    let lx=p.x-w*0.15,ly=cy+w*0.16;c.moveTo(lx,ly);
    for(let i=0;i<5;i++){lx+=(hash(i+Math.floor(leg.time*3))-0.5)*52;ly+=w*0.14;c.lineTo(lx,ly);}
    c.stroke();c.restore();}
  return {...p,cy,w};
}
function drawRings(c,leg){
  const next=leg.rings.find(r=>!r.hit);
  const pts=leg.rings.map(r=>({r,p:proj(leg,r.x,r.y,r.alt)}));
  // Dashed golden chain line threading the remaining rings.
  c.strokeStyle='rgba(255,209,102,0.65)';c.lineWidth=2.6;c.setLineDash([10,9]);
  c.beginPath();let started=false;
  for(const {r,p} of pts){ if(r.hit||!p) continue;
    if(!started){c.moveTo(W/2,470);started=true;} c.lineTo(p.x,p.y); }
  if(started)c.stroke(); c.setLineDash([]);
  for(const {r,p} of [...pts].sort((a,b)=>(b.p?.fwd||0)-(a.p?.fwd||0))){
    if(!p||p.fwd<130) continue; // threaded rings vanish behind you
    const rad=clamp(92*p.s,10,86), isNext=r===next;
    c.save();
    if(isNext){c.shadowColor='#ffb703';c.shadowBlur=26;}
    c.lineWidth=clamp(15*p.s,3.5,19);
    c.strokeStyle=r.hit?'rgba(120,220,150,0.8)':isNext?'#ffd166':'rgba(255,209,102,0.62)';
    c.beginPath();c.ellipse(p.x,p.y,rad,rad*0.92,0,0,7);c.stroke();
    c.shadowBlur=0;c.strokeStyle='rgba(255,255,255,0.9)';c.lineWidth=2.6;
    c.beginPath();c.ellipse(p.x,p.y,rad*0.85,rad*0.78,0,0,7);c.stroke();
    for(let i=0;i<8;i++){const a=i/8*6.28+leg.time*(isNext?1.8:0.4);
      c.fillStyle=r.hit?'#8be0a4':'#ff8c42';
      c.beginPath();c.arc(p.x+Math.cos(a)*rad,p.y+Math.sin(a)*rad*0.92,clamp(7*p.s,2.4,9),0,7);c.fill();}
    c.restore();
    // Only the NEXT ring is numbered — the one you must thread now.
    if(isNext&&rad>30)shadowTxt(c,String(r.id+1),p.x,p.y,Math.min(46,rad*0.62),'#ffffff');
    else if(r.hit&&rad>30)shadowTxt(c,'✓',p.x,p.y,Math.min(34,rad*0.5),'#b9f2c8');
  }
}

function drawGlider(c,g,big=false){
  const leg=g.leg, cx=W/2, cy=(big?502:516)+Math.sin(leg.time*2.2)*4-leg.pitch*30;
  const S=big?0.88:0.79;
  // Speed lines when diving fast — feel the bought speed.
  if(leg.speed>54){c.strokeStyle='rgba(255,255,255,0.45)';c.lineWidth=2.6;
    for(let i=0;i<10;i++){const a=hash(i*7+Math.floor(leg.time*9))*6.28;
      const r0=250+hash(i*11)*330,len=46+hash(i*13)*80;
      const x=cx+Math.cos(a)*r0,y=cy-40+Math.sin(a)*r0*0.55;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*len,y+Math.sin(a)*len*0.55);c.stroke();}}
  // Ribbon trail behind the wingtips.
  c.strokeStyle='rgba(255,255,255,0.6)';c.lineWidth=3.4;c.beginPath();
  leg.trail.forEach((tp,i)=>{const p=proj(leg,tp.x,tp.y,tp.alt);
    if(p){const x=clamp(p.x,-100,W+100),y=clamp(p.y,-60,H+60);
      i?c.lineTo(x,y):c.moveTo(x,y);}});c.stroke();
  // Soft shadow on the sea far below sells the altitude.
  const sh=clamp(leg.alt/950,0.14,0.85);
  c.fillStyle=`rgba(0,26,44,${0.36-sh*0.2})`;
  c.beginPath();c.ellipse(cx+leg.bank*90,cy+150+leg.alt*0.05,(250*sh+50)*S,(24*sh+7)*S,leg.bank*0.3,0,7);c.fill();
  c.save();c.translate(cx,cy);c.rotate(leg.bank*0.62);c.scale(S,S);
  const flex=Math.sin(leg.time*3)*5+Math.abs(leg.bank)*11;
  // Long sailplane wings, sunlit cream to ember tips, dark outline.
  for(const s of [-1,1]){
    const gr=c.createLinearGradient(0,0,s*340,0);
    gr.addColorStop(0,'#fff6e0');gr.addColorStop(0.7,'#ffd9a0');gr.addColorStop(1,'#e76f51');
    c.fillStyle=gr;c.beginPath();
    c.moveTo(s*20,-16);c.quadraticCurveTo(s*200,-40-flex,s*338,-20-flex);
    c.quadraticCurveTo(s*350,-4-flex,s*330,10-flex);
    c.quadraticCurveTo(s*190,20,s*22,20);c.closePath();c.fill();
    c.strokeStyle='#7a3f1d';c.lineWidth=3;c.stroke();
    c.fillStyle='rgba(38,70,83,0.85)';for(let i=1;i<=4;i++)
      c.fillRect(s*(70+i*58)-3.4,-27-flex*(i/4),6.8,38);}
  // Fuselage, canopy, pilot, MAIL pod, tail.
  const fg=c.createLinearGradient(0,-52,0,74);
  fg.addColorStop(0,'#f6a95c');fg.addColorStop(0.55,'#e76f51');fg.addColorStop(1,'#a83226');
  c.fillStyle=fg;c.beginPath();c.ellipse(0,9,33,79,0,0,7);c.fill();
  c.strokeStyle='#6e2115';c.lineWidth=3;c.stroke();
  c.fillStyle='#cdefff';c.beginPath();c.ellipse(0,-29,21,30,0,0,7);c.fill();
  c.strokeStyle='#264653';c.lineWidth=2.4;c.stroke();
  c.fillStyle='rgba(255,255,255,0.75)';c.beginPath();c.ellipse(-7,-40,7,13,-0.4,0,7);c.fill();
  c.fillStyle='#f2c094';c.beginPath();c.arc(0,-33,11,0,7);c.fill();
  c.fillStyle='#264653';c.beginPath();c.arc(0,-40,11.5,3.4,6.1);c.fill();
  c.fillStyle='#ffd166';rr(c,-24,17,48,34,5);c.fill();
  c.strokeStyle='#9a6a00';c.lineWidth=2.2;c.stroke();
  txt(c,'MAIL',0,34,16,'#6b4a00','center',900);
  for(const s of [-1,1]){c.fillStyle='#264653';c.beginPath();
    c.moveTo(s*9,64);c.lineTo(s*82,95);c.lineTo(s*86,77);c.lineTo(s*13,48);c.closePath();c.fill();}
  c.fillStyle='#e63946';c.beginPath();c.moveTo(-7,58);c.lineTo(0,17);c.lineTo(7,58);c.closePath();c.fill();
  // Scarf streaming in the slipstream.
  c.strokeStyle='#2a9d8f';c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(9,-27);
  c.quadraticCurveTo(50,-10+Math.sin(leg.time*7)*9,98,9+Math.sin(leg.time*7+1)*14);c.stroke();
  c.restore();
}


// Rival gliders in-scene: the nine racers ahead of you, drawn where their
// race progress puts them on the lane (lateral offsets keep them readable).
const RIVAL_COLORS=['#e63946','#457b9d','#2a9d8f','#f3722c','#9d4edd','#e9c46a','#00b4d8','#ef476f','#90be6d'];
function drawRivals(c,g){
  const leg=g.leg;
  const sorted=[...leg.rivals].map((rv,i)=>({...rv,i}))
    .sort((a,b)=>a.prog-b.prog);
  for(const rv of sorted){
    const fwd=520+(rv.prog-(leg.myProg||0))*6500;
    if(fwd<380||fwd>3800) continue;
    const lat=(rv.i%2?1:-1)*(300+(rv.i%3)*90)+Math.sin(leg.time*0.7+rv.i*2.4)*30;
    const alt=leg.alt+((rv.i%3)-1)*85;
    const dx=Math.sin(leg.heading)*fwd+Math.cos(leg.heading)*lat;
    const dy=-Math.cos(leg.heading)*fwd+Math.sin(leg.heading)*lat;
    const q=proj(leg,leg.x+dx,leg.y+dy,alt);
    if(!q||q.x<40||q.x>W-40||q.y<70||q.y>H-120) continue;
    const span=clamp(86*q.s,20,60), bank=Math.sin(leg.time*1.3+rv.i*1.7)*0.35;
    c.save();c.translate(q.x,q.y);c.rotate(bank);
    c.fillStyle='#fff3d6';
    c.beginPath();c.moveTo(-span/2,0);c.quadraticCurveTo(0,-span*0.16,span/2,0);
    c.quadraticCurveTo(0,span*0.1,-span/2,0);c.fill();
    c.strokeStyle='rgba(20,40,60,0.7)';c.lineWidth=1.6;c.stroke();
    c.fillStyle=RIVAL_COLORS[rv.i];
    c.beginPath();c.arc(-span/2,0,span*0.055,0,7);c.arc(span/2,0,span*0.055,0,7);c.fill();
    c.beginPath();c.ellipse(0,span*0.05,span*0.06,span*0.15,0,0,7);c.fill();
    c.fillStyle='#264653';
    c.beginPath();c.moveTo(-span*0.16,span*0.2);c.lineTo(span*0.16,span*0.2);
    c.lineTo(0,span*0.1);c.closePath();c.fill();
    c.restore();

  }
}

function drawHUD(c,g,stormInfo){
  const leg=g.leg, st=stats(g), cargo=CARGO[leg.route.cargo];
  const dTo=dist(leg,leg.to);
  // Top-left: ONE route chip. Top-right: ONE score/race chip. That's it.
  chip(c,16,14,372,58);
  txt(c,`ROUTE ${leg.route.id+1}/36 · ${leg.from.name} → ${leg.to.name}`,32,34,18,'#ffffff','left',900);
  txt(c,`${cargo.icon} ${cargo.name} · pay ${leg.route.pay+cargo.pay}c · ${Math.round(dTo)} m to runway`,32,57,14,'#ffe2a8');
  const place=1+leg.rivals.filter(rv=>rv.prog>leg.myProg).length;
  chip(c,W-388,14,372,58);
  txt(c,`SCORE ${g.score+leg.scoreLeg}`,W-372,34,20,'#ffd166','left',900);
  txt(c,`◎ ${leg.ringsHit}/${leg.rings.length} · chain ×${Math.max(1,leg.chain)}`,W-32,34,15,'#ffffff','right',800);
  txt(c,`RACE ${place}${['st','nd','rd'][place-1]||'th'} of 10 · ${leg.weather.name}`,W-202,57,14,'#cfe8f2','center',800);
  // Annotated action moment (cover staging): three callouts, leader lines.
  if(g.annotate){
    const next=leg.rings.find(r=>!r.hit);
    const th=leg.thermals[0], stm=leg.storms[0];
    const calls=[
      {x:28,label:`▲ THERMAL ${leg.vario>=0?'+':''}${leg.vario.toFixed(1)} — bank to climb`,
       p:th?proj(leg,th.x,th.y,leg.alt+180):null,fill:'rgba(122,74,0,0.92)',line:'#ffb703'},
      {x:640,label:next?`◎ RING ${next.id+1} · CHAIN ×${Math.max(1,leg.chain)}`:'◎ RING CHAIN',
       p:next?proj(leg,next.x,next.y,next.alt):null,fill:'rgba(8,32,48,0.88)',line:'#ffd166'},
      {x:1002,label:stm?`⚠ ${stm.name.toUpperCase()}`:'⚠ STORM FRONT',
       p:stm?proj(leg,stm.x,stm.y,leg.alt+280):null,fill:'rgba(90,18,24,0.92)',line:'#ff8c42'}];
    for(const call of calls){
      if(call.p){c.strokeStyle='rgba(255,255,255,0.85)';c.lineWidth=2;c.setLineDash([5,5]);
        c.beginPath();c.moveTo(call.x+125,126);c.lineTo(call.p.x,call.p.y);c.stroke();c.setLineDash([]);
        c.fillStyle='#ffffff';c.beginPath();c.arc(call.p.x,call.p.y,4.5,0,7);c.fill();}
      chip(c,call.x,92,250,34,call.fill,call.line);
      txt(c,call.label,call.x+125,109,14.5,'#fff8e7','center',900);}
  }
  // Centre pill: stall / flare / thermal — one at a time, only when it matters.
  if(leg.stall){chip(c,W/2-215,84,430,40,'rgba(120,20,20,0.94)','#ff6b6b');
    txt(c,'⚠ STALL — DIVE (↓) TO BUY SPEED',W/2,104,18,'#ffffff','center',900);}
  else if(leg.canLand){chip(c,W/2-250,84,500,42,'rgba(18,90,50,0.94)','#8be0a4');
    txt(c,`FLARE! align RWY ${String(leg.to.runway).padStart(3,'0')}° · SPACE to bleed speed`,W/2,105,18,'#eaffef','center',900);}
  else if(leg.inThermal&&!g.annotate){chip(c,W/2-170,84,340,38,'rgba(122,74,0,0.92)','#ffb703');
    txt(c,`▲ THERMAL ${leg.vario>=0?'+':''}${leg.vario.toFixed(1)} m/s — bank to climb`,W/2,103,16,'#fff3d6','center',900);}
  // Named-storm warning only when imminent (annotation covers the cover).
  if(!g.annotate&&stormInfo&&stormInfo.d<1800){const {s:stm,d}=stormInfo;
    chip(c,W-388,80,372,34,'rgba(90,18,24,0.92)','#ff8c42');
    txt(c,`⚠ ${stm.name.toUpperCase()} ${Math.round(d)} m — climb above 760 m`,W-202,97,14,'#ffd9a0','center',900);}
  // Combo popup: pops in, fades out (suppressed under annotations).
  if(leg.msgT>0&&!g.annotate){const pop=1+Math.max(0,leg.msgT-2.7)*0.9;
    c.save();c.globalAlpha=clamp(leg.msgT/0.8,0,1);
    shadowTxt(c,leg.msg,W/2,146,Math.round(31*pop),'#ffd166');c.restore();}
  // Bottom: ONE slim instrument bar — ALT/SPEED/VARIO, race ribbon, hull.
  chip(c,16,H-70,1248,54,'rgba(8,32,48,0.8)');
  const cells=[['ALT',`${Math.round(leg.alt)} m`,'#8be0a4'],
    ['SPEED',`${Math.round(leg.speed)}`,'#ffd166'],
    ['VARIO',`${leg.vario>=0?'+':''}${leg.vario.toFixed(1)}`,leg.vario>=0?'#8be0a4':'#ff8c42']];
  cells.forEach(([label,value,color],i)=>{const x=40+i*118;
    txt(c,label,x,H-52,11,'#9db8c4','left',800);
    txt(c,value,x,H-30,26,color,'left',900);});
  const rx0=478,rx1=800,ry=H-34;
  txt(c,leg.from.name,rx0,ry-19,12,'rgba(255,248,231,0.85)','left',700);
  txt(c,leg.to.name,rx1,ry-19,12,'#ffd166','right',900);
  c.strokeStyle='rgba(255,248,231,0.55)';c.lineWidth=3;
  c.beginPath();c.moveTo(rx0,ry);c.lineTo(rx1,ry);c.stroke();
  c.fillStyle='#ffd166';c.beginPath();c.arc(rx1,ry,6,0,7);c.fill();
  for(const rv of leg.rivals){c.fillStyle=rv.prog>leg.myProg?'#ff8c66':'#7fd1a8';
    c.beginPath();c.arc(rx0+(rx1-rx0)*clamp(rv.prog,0,1),ry,4,0,7);c.fill();}
  const mx=rx0+(rx1-rx0)*clamp(leg.myProg,0,1);
  c.fillStyle='#ffffff';c.beginPath();c.moveTo(mx,ry-11);c.lineTo(mx+8,ry+7);c.lineTo(mx-8,ry+7);c.closePath();c.fill();
  txt(c,`HULL ${Math.max(0,Math.round(leg.hull))}/${st.hullMax} · ${g.credits}c · ${st.glider.name}`,850,H-52,13,'#ffffff','left',800);
  bar(c,850,H-40,394,12,leg.hull/st.hullMax,leg.hull>st.hullMax*0.35?'#43aa8b':'#e63946');
}

function drawScene(c,g,bigGlider=false){
  drawSky(c,g); const leg=g.leg; if(!leg) return null;
  const objs=[];
  for(const is of g.islands)objs.push({k:'is',o:is,f:dist(leg,is)});
  for(const th of [...leg.thermals].sort((a,b)=>dist(leg,a)-dist(leg,b)).slice(0,2))
    objs.push({k:'th',o:th,f:dist(leg,th)});
  for(const s of leg.storms)objs.push({k:'st',o:s,f:dist(leg,s)});
  objs.sort((a,b)=>b.f-a.f);
  let stormInfo=null;
  for(const {k,o,f} of objs){
    if(k==='is')drawIsland(c,g,o,leg);
    else if(k==='th')drawThermal(c,g,o,leg);
    else {const p=drawStorm(c,g,o,leg);
      if(f<2400&&(!stormInfo||f<stormInfo.d))stormInfo={s:o,d:f,p};}}
  drawRivals(c,g);
  if(g.screen!=='title')drawRings(c,leg); // title is hero art, no HUD clutter
  // Target arrow only when the runway is off-screen.
  const tp=proj(leg,leg.to.x,leg.to.y,0);
  if(!tp||tp.x<70||tp.x>W-70){const err=angDiff(bearing(leg,leg.to),leg.heading);
    const ax=clamp(W/2+Math.sin(err)*520,80,W-80);
    c.save();c.translate(ax,196);c.rotate(err);
    c.fillStyle='#e63946';c.beginPath();c.moveTo(0,-28);c.lineTo(18,17);c.lineTo(-18,17);c.closePath();c.fill();c.restore();
    shadowTxt(c,`${leg.to.name} ${Math.round(dist(leg,leg.to))} m`,ax,240,17,'#ffffff');}
  drawGlider(c,g,bigGlider);
  return stormInfo;
}

function overlay(c,alpha=0.45){c.fillStyle=`rgba(4,26,40,${alpha})`;c.fillRect(0,0,W,H);}
function bigTitle(c,g){
  // Hero art, not a text box: scene + glider carry it, type sits on top.
  const grad=c.createLinearGradient(0,0,0,340);
  grad.addColorStop(0,'rgba(10,50,80,0.52)');grad.addColorStop(1,'rgba(10,50,80,0)');
  c.fillStyle=grad;c.fillRect(0,0,W,310);
  shadowTxt(c,'WINDWARD POST',W/2,82,88,'#ffd166');
  shadowTxt(c,'NO ENGINE — ALTITUDE IS CURRENCY, THERMALS ARE INCOME',W/2,152,27,'#ffffff');
  shadowTxt(c,'Dive to buy speed · bank in a thermal to climb · land the mail',W/2,192,20,'#ffe2a8','center',700);
  const counts=`${COUNTS.islands} ISLANDS · ${COUNTS.routes} MAIL ROUTES · ${COUNTS.gliders} GLIDERS · ${COUNTS.upgrades} UPGRADES · ${COUNTS.weathers} STORM FRONTS · ${COUNTS.rivals} RIVAL PILOTS`;
  c.font=F(19,900);const cw=c.measureText(counts).width+48;
  chip(c,W/2-cw/2,222,cw,42,'rgba(8,32,48,0.82)');
  txt(c,counts,W/2,243,19,'#ffd166','center',900);
  if(g.meta&&(g.meta.best||g.meta.wins))
    shadowTxt(c,`Best score ${g.meta.best||0} · campaigns won ${g.meta.wins||0}`,W/2,292,16,'#e8f4f8','center',700);
  btn(c,W/2-330,636,310,56,'▶  FLY ROUTE 1','start',true);
  btn(c,W/2-10,636,310,56,'CHART & HANGAR','map');
  btn(c,W-196,636,180,56,'? HOW TO FLY','help');
}
function drawMap(c,g){
  overlay(c,0.55); chip(c,36,28,1208,664,'rgba(6,36,54,0.97)','rgba(255,209,102,0.7)');
  const route=ROUTES[g.routeIdx], from=g.islands[route.from], to=g.islands[route.to];
  txt(c,'ARCHIPELAGO CHART & HANGAR',70,62,28,'#ffd166','left',900);
  txt(c,`${g.credits} credits · score ${g.score} · route ${g.routeIdx+1}/36 · day ${g.day}`,1210,62,17,'#ffe2a8','right',800);
  chip(c,60,88,560,430,'rgba(10,77,110,0.92)','rgba(255,209,102,0.4)');
  txt(c,'24 ISLANDS · 36 MAIL ROUTES',76,106,13,'rgba(255,226,168,0.9)','left',900);
  const mx=x=>340+x/13, my=y=>303+y/13;
  c.strokeStyle='rgba(255,209,102,0.95)';c.lineWidth=3;c.setLineDash([8,6]);
  c.beginPath();c.moveTo(mx(from.x),my(from.y));c.lineTo(mx(to.x),my(to.y));c.stroke();c.setLineDash([]);
  for(const is of g.islands){const x=mx(is.x),y=my(is.y);
    c.fillStyle=is.color;c.beginPath();c.ellipse(x,y,22,13,0,0,7);c.fill();
    c.fillStyle='#2e7d4f';c.beginPath();c.ellipse(x,y-4,15,9,0,0,7);c.fill();
    txt(c,is.name,x,y+([21,-23,30][is.id%3]),10.5,'#ffffff','center',700);}
  txt(c,`NEXT: ${route.name}`,340,482,16,'#ffffff','center',900);
  txt(c,`${CARGO[route.cargo].icon} ${CARGO[route.cargo].name} · ${route.rings} rings · ${route.storms} storm front(s) · pay ${route.pay+CARGO[route.cargo].pay}c`,340,505,14,'#cfe8f2','center');
  txt(c,'GLIDERS (8) — click to buy / fly',660,104,17,'#ffd166','left',900);
  GLIDERS.forEach((gl,i)=>{const y=124+i*46, owned=g.ownedGliders.includes(i);
    btn(c,660,y,548,40,`${g.glider===i?'▶ ':''}${gl.name} · cruise ${gl.cruise} · sink ${gl.sink} · hull ${gl.hull} · ${owned?'owned':gl.cost+'c'}`,
      'glider:'+i,g.glider===i);});
  txt(c,'UPGRADES (18) — click to fit · 12 storm fronts · 9 rival pilots',660,508,16,'#ffd166','left',900);
  UPGRADES.forEach((u,i)=>{const x=660+(i%3)*186,y=530+Math.floor(i/3)*26;
    const fitted=g.upgrades.includes(i);
    txt(c,`${fitted?'✓':'·'} ${u.name} ${fitted?'':u.cost+'c'}`,x,y,11.5,fitted?'#8be0a4':'#cfe8f2');});
  UPGRADES.forEach((u,i)=>{const x=660+(i%3)*186,y=530+Math.floor(i/3)*26;
    buttons.push({x:x-4,y:y-12,w:182,h:24,action:'upgrade:'+i});});
  btn(c,60,540,340,58,`▶ LAUNCH ROUTE ${g.routeIdx+1}`,'launch',true);
  btn(c,420,540,200,58,'REPAIR HULL','repair');
  if(g.message)txt(c,g.message,640,630,17,'#ffe2a8','center',800);
  txt(c,'Earn credits landing mail. Better wings sink slower, climb faster, dive harder.',340,630,14,'#9db8c4','center');
}
function drawDebrief(c,g){
  const d=g.debrief; overlay(c,0.38);
  chip(c,310,76,660,548,'rgba(6,36,54,0.96)','rgba(255,209,102,0.7)');
  shadowTxt(c,'MAIL DELIVERED!',600,132,44,'#8be0a4');
  txt(c,d.route.name,W/2,176,19,'#ffffff','center',800);
  // Postmark stamp.
  c.save();c.translate(892,148);c.rotate(0.32);
  c.strokeStyle='rgba(255,140,66,0.9)';c.lineWidth=3.4;
  c.beginPath();c.arc(0,0,44,0,7);c.stroke();
  c.beginPath();c.arc(0,0,35,0,7);c.stroke();
  txt(c,'POSTED',0,-9,15,'#ff8c42','center',900);
  txt(c,'✓',0,13,20,'#ff8c42','center',900);c.restore();
  const rows=[[`Cargo pay (${d.cargo.icon} ${d.cargo.name})`,`${d.pay}c`],
    [`◎ Rings ${d.rings}/${d.ringsTotal} · best chain ×${Math.max(1,d.chain)}`,`+${d.ringScore}`],
    [`Smooth landing`,`+${d.smooth}`],
    [`Rival race: place ${d.place} of 10`,`+${d.placeBonus}c`],
    [`Flight time`,`${Math.round(d.time)}s`],[`Hull remaining`,`${d.hullPct}%`],
    [`LEG TOTAL`,`${d.total}`],[`Credits now`,`${g.credits}c`]];
  rows.forEach(([a,b],i)=>{const last2=i>=6;
    if(i===6){c.strokeStyle='rgba(255,209,102,0.6)';c.lineWidth=2;
      c.beginPath();c.moveTo(370,216+i*34-18);c.lineTo(910,216+i*34-18);c.stroke();}
    txt(c,a,370,216+i*34,last2?19:17,last2?'#ffd166':'#cfe8f2','left',last2?900:700);
    txt(c,b,910,216+i*34,last2?21:17,'#ffe2a8','right',900);});
  if(g.event){chip(c,350,496,580,112,'rgba(122,74,0,0.92)','#ffb703');
    txt(c,g.event.text,W/2,524,17,'#fff3d6','center',800);
    btn(c,366,544,262,48,g.event.a,'event:0');btn(c,652,544,262,48,g.event.b,'event:1');}
  else btn(c,W/2-190,524,380,58,g.routeIdx>=35?'FINISH CAMPAIGN':'NEXT ROUTE →','next',true);
}
function drawEnd(c,g,won){
  overlay(c,won?0.34:0.6);
  chip(c,290,130,700,440,won?'rgba(16,64,40,0.95)':'rgba(64,16,22,0.95)',won?'#8be0a4':'#ff8c42');
  txt(c,won?'POSTMASTER OF THE ARCHIPELAGO!':'GLIDER WRECKED',W/2,200,35,won?'#ffe2a8':'#ffd9a0','center',900);
  txt(c,won?'All 36 routes flown on weather alone. No engine. No excuses.'
           :'The sea keeps the mail this time. The thermals forgive you.',W/2,248,18,'#ffffff','center');
  const rows=[['Routes delivered',`${g.legsDone}/36`],['Final score',String(g.score)],
    ['Credits',`${g.credits}c`],['Best ring chain',`×${Math.max(1,g.bestChain)}`],
    ['Glider',GLIDERS[g.glider].name],['Upgrades fitted',`${g.upgrades.length}/18`]];
  rows.forEach(([a,b],i)=>{txt(c,a,420,300+i*36,17,'#cfe8f2');
    txt(c,b,860,300+i*36,17,'#ffe2a8','right',900);});
  btn(c,W/2-190,500,380,54,'FLY A NEW CAMPAIGN','restart',true);
}
function drawHelp(c){
  overlay(c,0.68);chip(c,250,66,780,588,'rgba(6,36,54,0.97)','rgba(255,209,102,0.7)');
  txt(c,'HOW TO FLY — THE ONE RULE',W/2,110,29,'#ffd166','center',900);
  const lines=['NO ENGINE. Altitude is currency, thermals are income.',
    '','← → or A/D — bank (turn). Banking inside a ▲ thermal climbs faster.',
    '↑ / W — climb: spends speed.   ↓ / S — dive: buys speed back.',
    'SPACE — flare: bleed speed for landing. Too slow = STALL.',
    '','◎ Thread the numbered rings in order for chain-multiplied score.',
    'Named storm fronts wear your hull — climb above 760 m or detour.',
    'Nine rival pilots race each leg; land first for the place bonus.',
    'Land on the TARGET runway: low, under 58 m/s, aligned with its heading.',
    '','M — chart & hangar (8 gliders, 18 upgrades) between routes.',
    'P — pause · H — this help · mouse/touch buttons work too.',
    '','Deliver all 36 routes across 24 islands to win the campaign.'];
  lines.forEach((s,i)=>txt(c,s,W/2,152+i*31,17.5,'#ffffff','center',700));
  btn(c,W/2-130,592,260,44,'CLOSE (H)','help');
}

export function draw(c,g){
  buttons=[];
  const stormInfo=drawScene(c,g,g.screen==='title');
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
