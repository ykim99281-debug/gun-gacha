// 코어 브레이크: 레이캐스팅 1인칭 전술 슈팅
const FPS=(()=>{
const MAP=[
"########################",
"#........#.............#",
"#........#.............#",
"#..##....#....##...##..#",
"#..##.............##...#",
"#........#.............#",
"####..####.....#.......#",
"#.........#....#....####",
"#.........#............#",
"#...##....#####..###...#",
"#...##.................#",
"#..........##......#...#",
"#######....##......#...#",
"#......................#",
"#..........#...........#",
"########################"];
const W=640,H=360,FOV=1.15,SITE={x:16,y:1,w:7,h:5},SPAWN={x:2.5,y:14};
const POSTS=[[18.5,2.5],[18.5,8.5],[13,4],[13.5,10.5],[5,3]];
const DIFF={easy:{n:3,react:1.2,hit:.4,dmg:7,cd:1,spd:1.1,pay:.7},normal:{n:4,react:.8,hit:.55,dmg:9,cd:.75,spd:1.5,pay:1},hard:{n:5,react:.45,hit:.72,dmg:12,cd:.55,spd:1.9,pay:1.6}};
const NAMES=["까마귀","늑대","살모사","독수리","하이에나"];
let D,feed=[],marker=0,hurt=0,hurtA=0,joy=null,seen=0,ac;
function sound(freq,dur,type="square",vol=.08,end=freq/4){
 try{ac=ac||new AudioContext();if(ac.state==="suspended")ac.resume();
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur)}catch(e){}
}
const wall=(x,y)=>(MAP[y|0]||"")[x|0]!==".";
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let cv,cx,root,opt,P,bots,smokes,core,phase,clock,round,win,lose,kills,earn,raf,last,keys={},move={x:0,y:0},firing,planting,msg,msgT,flash,z=[];

function los(a,b){
 const d=dist(a,b),n=Math.ceil(d*8);
 for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
  if(wall(x,y)||smokes.some(s=>Math.hypot(s.x-x,s.y-y)<1.1))return false}
 return true;
}
function path(from,to){ // BFS, 다음 칸 반환
 const key=(x,y)=>y*24+x,s=[from.x|0,from.y|0],g=[to.x|0,to.y|0],prev={},q=[g];prev[key(...g)]=g;
 while(q.length){const [x,y]=q.shift();if(x===s[0]&&y===s[1]){const n=prev[key(x,y)];return{x:n[0]+.5,y:n[1]+.5}}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(!wall(a,b)&&!prev[key(a,b)]){prev[key(a,b)]=[x,y];q.push([a,b])}}}
 return from;
}
function walk(o,dx,dy){const r=.22;
 if(!wall(o.x+dx+Math.sign(dx)*r,o.y-r)&&!wall(o.x+dx+Math.sign(dx)*r,o.y+r))o.x+=dx;
 if(!wall(o.x-r,o.y+dy+Math.sign(dy)*r)&&!wall(o.x+r,o.y+dy+Math.sign(dy)*r))o.y+=dy;
}
function say(t,s=2){msg=t;msgT=s}
function newRound(){
 round++;P={...SPAWN,a:-.15,pitch:0,recoil:0,hp:100,ammo:25,reload:0,cool:0,dash:1,smoke:1,heal:1,dashT:0};
 bots=POSTS.slice(0,D.n).map(([x,y],i)=>({name:NAMES[i],x,y,hp:100,post:{x,y},see:0,cool:0,alert:null,hit:0}));
 smokes=[];feed=[];core=null;planting=0;phase="buy";clock=4;say("라운드 "+round+" 준비",4);
}
function endRound(ok,why){
 if(phase==="over")return;phase="over";clock=3;
 if(ok){win++;earn+=Math.round(100*D.pay);sound(520,.5,"triangle",.15,1040)}else{lose++;sound(300,.6,"sawtooth",.1,80)}
 say((ok?"라운드 승리":"라운드 패배")+" · "+why,3);
}
function shoot(){
 if(phase!=="live"&&phase!=="planted")return;
 if(P.cool>0||P.reload>0)return;
 if(P.ammo<=0){reload();return}
 P.ammo--;P.cool=.15;flash=.06;sound(160+(opt.gun.no/20|0)*90,.12);
 let best=null,bd=1e9;
 for(const b of bots){if(b.hp<=0)continue;b.alert=b.alert||{x:P.x,y:P.y};
  const s=project(b);if(!s||s.d>=bd)continue;
  if(Math.abs(W/2-s.sx)<s.h*.24&&H/2>s.top&&H/2<s.top+s.h&&los(P,b)){best={b,s};bd=s.d}}
 if(best){const {b,s}=best,head=H/2<s.top+s.h*.3,d=(18+opt.gun.dmg*.5)*(head?3:1);
  b.hp-=d;b.hit=.12;marker=head?.25:.15;sound(head?1400:900,.06,"sine",.15,head?900:700);
  if(b.hp<=0){kills++;earn+=Math.round(30*D.pay);feed.push({t:`${opt.nick} ▸ ${b.name}${head?" (헤드샷)":""}`,l:4});say(head?"헤드샷!":"처치",1)}}
 P.recoil=Math.min(24,P.recoil+4); // 반동
}
function reload(){if(!P.reload&&P.ammo<25){P.reload=1.2;sound(240,.15,"triangle",.1,480)}}
function ability(k){
 if(phase!=="live"&&phase!=="planted")return;
 if(!P[k])return;
 if(k==="heal"&&P.hp>=100)return;
 P[k]=0;
 if(k==="dash")P.dashT=.18;
 if(k==="heal")P.hp=Math.min(100,P.hp+60);
 if(k==="smoke"){let x=P.x,y=P.y;for(let i=0;i<40;i++){const nx=x+Math.cos(P.a)*.1,ny=y+Math.sin(P.a)*.1;if(wall(nx,ny))break;x=nx;y=ny}smokes.push({x,y,t:10})}
}
const inSite=()=>P.x>=SITE.x&&P.x<SITE.x+SITE.w&&P.y>=SITE.y&&P.y<SITE.y+SITE.h;

function update(dt){
 msgT-=dt;flash-=dt;marker-=dt;hurt-=dt;feed=feed.filter(k=>(k.l-=dt)>0);
 if(phase==="buy"){if((clock-=dt)<=0){phase="live";clock=90;say("구역 A에 코어를 설치해",3)}return}
 if(phase==="over"){if((clock-=dt)<=0){if(win>=3||lose>=3)finish();else newRound()}return}
 clock-=dt;P.cool-=dt;
 if(P.reload>0&&(P.reload-=dt)<=0){P.reload=0;P.ammo=25}
 // 조준 보정과 자동 발사
 let near=null,na=1;
 for(const b of bots){if(b.hp<=0)continue;const s=project(b);if(!s||!los(P,b))continue;const a=Math.atan2(b.y-P.y,b.x-P.x)-P.a,d=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(d)<Math.abs(na)){na=d;near={s}}}
 if(near&&opt.touch&&(firing||opt.auto)&&Math.abs(na)<.12)P.a+=na*Math.min(1,dt*6);
 const on=near&&Math.abs(W/2-near.s.sx)<near.s.h*.2&&H/2>near.s.top&&H/2<near.s.top+near.s.h;
 seen=on?seen+dt:0;
 if(firing||(opt.auto&&seen>.12))shoot();
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-move.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+move.x;
 const l=Math.max(1,Math.hypot(f,r));f/=l;r/=l;
 let sp=3*dt;if(P.dashT>0){P.dashT-=dt;sp=11*dt;if(!f&&!r)f=1}
 const c=Math.cos(P.a),s=Math.sin(P.a);walk(P,(c*f-s*r)*sp,(s*f+c*r)*sp);
 P.recoil*=1-Math.min(1,dt*8);
 smokes=smokes.filter(m=>(m.t-=dt)>0);
 if(!core){
  if((keys.KeyF||keys.plant)&&inSite()&&!f&&!r){if((planting+=dt)>=3){core={x:P.x,y:P.y,defuse:0};phase="planted";clock=25;planting=0;say("코어 설치 완료! 지켜!",3)}}
  else planting=0;
 }
 let defusing=false;
 for(const b of bots){
  if(b.hp<=0)continue;b.hit-=dt;b.cool-=dt;
  const d=dist(P,b),see=d<13&&los(b,P);
  if(see){b.alert={x:P.x,y:P.y};b.see+=dt;
   if(b.see>D.react&&b.cool<=0){b.cool=D.cd+Math.random()*.4;sound(110,.1,"sawtooth",.05);if(Math.random()<D.hit-d*.025){P.hp-=D.dmg;hurt=.6;hurtA=Math.atan2(b.y-P.y,b.x-P.x);sound(90,.15,"sine",.2,40)}}
  }else{b.see=0;
   const goal=core||b.alert||b.post;
   if(core&&dist(b,core)<.7){defusing=true}
   else if(dist(b,goal)>.3){const n=path(b,goal),m=Math.max(.001,dist(b,n));walk(b,(n.x-b.x)/m*D.spd*dt,(n.y-b.y)/m*D.spd*dt)}
   else b.alert=null;
  }
 }
 if(core){core.defuse=defusing?core.defuse+dt:0;if((core.beep=(core.beep||0)-dt)<=0){core.beep=Math.max(.15,clock/25);sound(1200,.06,"sine",.08,1200)}}
 if(P.hp<=0){P.hp=0;endRound(false,"쓰러짐")}
 else if(bots.every(b=>b.hp<=0))endRound(true,"적 전멸");
 else if(core&&core.defuse>=5)endRound(false,"코어 해제당함");
 else if(clock<=0)endRound(!!core,core?"코어 폭발":"시간 초과");
}

function project(o){
 const dx=o.x-P.x,dy=o.y-P.y;let a=Math.atan2(dy,dx)-P.a;a=Math.atan2(Math.sin(a),Math.cos(a));
 if(Math.abs(a)>FOV)return null;
 const d=Math.hypot(dx,dy)*Math.cos(a);if(d<.2)return null;
 const f=W/2/Math.tan(FOV/2),wh=f/d,hor=H/2+P.pitch+P.recoil,h=wh*.8;
 return{sx:W/2+Math.tan(a)*f,d,h,top:hor+wh/2-h,wh,hor};
}
function draw(){
 const hor=H/2+P.pitch+P.recoil,f=W/2/Math.tan(FOV/2);
 const grad=(y0,y1,a,b)=>{const g=cx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);cx.fillStyle=g;cx.fillRect(0,y0,W,y1-y0)};
 grad(0,hor,"#0d1630","#5a5f86");grad(hor,H,"#2a2522","#6a5a48");
 for(let i=0;i<W;i+=2){
  const a=P.a+Math.atan((i-W/2)/f),rx=Math.cos(a),ry=Math.sin(a);
  let mx=P.x|0,my=P.y|0,side=0;const ddx=Math.abs(1/rx),ddy=Math.abs(1/ry),sx=rx<0?-1:1,sy=ry<0?-1:1;
  let tx=(rx<0?P.x-mx:mx+1-P.x)*ddx,ty=(ry<0?P.y-my:my+1-P.y)*ddy,t=0;
  for(let k=0;k<64;k++){if(tx<ty){t=tx;tx+=ddx;mx+=sx;side=0}else{t=ty;ty+=ddy;my+=sy;side=1}if(wall(mx,my))break}
  const d=t*Math.cos(a-P.a),h=f/d,sh=Math.max(.25,1-d/18);z[i]=z[i+1]=d;
  const site=mx>=SITE.x-1&&my<=SITE.y+SITE.h;
  const col=site?[190,120,70]:[90,130,150];
  cx.fillStyle=`rgb(${col.map(v=>v*sh*(side?.75:1)|0)})`;cx.fillRect(i,hor-h/2,2,h);
  let u=side?P.x+t*rx:P.y+t*ry;u-=Math.floor(u);
  cx.fillStyle="#0005";if(u<.03||u>.97)cx.fillRect(i,hor-h/2,2,h);
  for(const v of [.33,.66])cx.fillRect(i,hor-h/2+h*v,2,Math.max(1,h*.012));
  cx.fillStyle=site?`rgba(255,190,60,${sh})`:`rgba(80,230,220,${sh*.7})`;cx.fillRect(i,hor-h/2+h*.08,2,Math.max(1,h*.025));
 }
 const things=[...bots.filter(b=>b.hp>0).map(o=>({o,t:"bot"})),...smokes.map(o=>({o,t:"smoke"})),...(core?[{o:core,t:"core"}]:[])];
 things.map(x=>({...x,s:project(x.o)})).filter(x=>x.s).sort((a,b)=>b.s.d-a.s.d).forEach(({o,t,s})=>{
  const w=t==="smoke"?s.wh*2.2:t==="core"?s.wh*.3:s.h*.4,x0=s.sx-w/2;
  cx.save();cx.beginPath();
  for(let i=Math.max(0,x0|0)&~1;i<Math.min(W,x0+w);i+=2)if(z[i]>s.d)cx.rect(i,0,2,H);
  cx.clip();
  if(t==="bot"){
   const y=s.top,h=s.h,x=s.sx,hit=o.hit>0,R=(c,px,py,pw,ph)=>{cx.fillStyle=hit?"#fff":c;cx.fillRect(x+px*h,y+py*h,pw*h,ph*h)};
   cx.fillStyle="#0006";cx.beginPath();cx.ellipse(x,y+h,h*.22,h*.035,0,0,7);cx.fill();
   R("#1e222c",-.14,.68,.11,.31);R("#1e222c",.03,.68,.11,.31);
   R("#8e2436",-.18,.27,.36,.43);R("#c3364a",-.18,.27,.18,.43);R("#2b2f3a",-.13,.33,.26,.24);R("#ffb347",-.1,.37,.07,.05);
   R("#7a1f30",-.25,.29,.07,.3);R("#7a1f30",.18,.29,.07,.3);R("#111",-.2,.48,.3,.06);R("#111",-.07,.53,.05,.08);
   cx.fillStyle=hit?"#fff":"#e8b48c";cx.beginPath();cx.arc(x,y+h*.16,h*.11,0,7);cx.fill();
   cx.fillStyle=hit?"#fff":"#3a4050";cx.beginPath();cx.arc(x,y+h*.14,h*.125,Math.PI,0);cx.fill();R("#ff5a3c",-.09,.15,.18,.035);
   cx.fillStyle="#f33";cx.fillRect(x-h*.18,y-8,h*.36*Math.max(0,o.hp)/100,3);
   cx.fillStyle="#fff";cx.font="bold 11px system-ui";cx.textAlign="center";cx.fillText(o.name,x,y-12);
  }else if(t==="smoke"){cx.globalAlpha=.85;cx.fillStyle="#9fb0c4";cx.beginPath();cx.arc(s.sx,s.hor,w/2,0,7);cx.fill()}
  else{cx.fillStyle=performance.now()%600<300?"#ffd23f":"#ff5a3c";cx.fillRect(x0,s.hor+s.wh/2-w,w,w)}
  cx.restore();
 });
 // 총
 const im=opt.img,run=Math.hypot(move.x,move.y)+(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD?1:0),sway=Math.sin(performance.now()/110)*4*Math.min(1,run),kick=flash>0?10:0,drop=P.reload?70:0;
 if(flash>0){cx.strokeStyle="#ffe08a99";cx.lineWidth=2;cx.beginPath();cx.moveTo(W*.64,H-78);cx.lineTo(W/2,H/2);cx.stroke()}
 if(im.complete&&im.width){const gw=200,gh=Math.min(112,gw*im.height/im.width),ww=gh*im.width/im.height;
  cx.save();cx.translate(W*.74+sway+kick,H-52+Math.abs(sway)+drop+kick);cx.rotate(.16);cx.scale(-1,1);cx.drawImage(im,-ww/2,-gh/2,ww,gh);cx.restore()}
 if(flash>0){cx.fillStyle="#ffd23f";cx.beginPath();for(let k=0;k<12;k++){const r=k%2?7:22,q=k*Math.PI/6;cx.lineTo(W*.62+Math.cos(q)*r,H-76+Math.sin(q)*r)}cx.fill()}
 if(hurt>0){const q=hurtA-P.a-Math.PI/2;cx.strokeStyle=`rgba(255,40,40,${hurt})`;cx.lineWidth=10;cx.beginPath();cx.arc(W/2,H/2,70,q-.4,q+.4);cx.stroke();cx.lineWidth=24;cx.strokeRect(0,0,W,H)}
 cx.fillStyle=seen?"#f55":"#3f8";cx.fillRect(W/2-1,H/2-9,2,6);cx.fillRect(W/2-1,H/2+3,2,6);cx.fillRect(W/2-9,H/2-1,6,2);cx.fillRect(W/2+3,H/2-1,6,2);
 if(marker>0){cx.strokeStyle=marker>.15?"#fd3":"#fff";cx.lineWidth=2;cx.beginPath();for(const [x,y] of [[1,1],[-1,1],[1,-1],[-1,-1]]){cx.moveTo(W/2+x*6,H/2+y*6);cx.lineTo(W/2+x*13,H/2+y*13)}cx.stroke()}
 if(joy){const k=W/cv.getBoundingClientRect().width,r=cv.getBoundingClientRect(),oy=(r.height-H/k)/2,x=(joy.x-r.left)*k,y=(joy.y-r.top-oy)*k;cx.strokeStyle="#fff6";cx.lineWidth=2;cx.beginPath();cx.arc(x,y,36,0,7);cx.stroke();cx.fillStyle="#fff8";cx.beginPath();cx.arc(x+move.x*36,y+move.y*36,14,0,7);cx.fill()}
 // 미니맵
 const m=5;cx.fillStyle="#000a";cx.fillRect(4,4,24*m,16*m);cx.fillStyle="#c77b3055";cx.fillRect(4+SITE.x*m,4+SITE.y*m,SITE.w*m,SITE.h*m);
 cx.fillStyle="#678";MAP.forEach((row,y)=>[...row].forEach((ch,x)=>ch==="#"&&cx.fillRect(4+x*m,4+y*m,m,m)));
 const dot=(o,c)=>{cx.fillStyle=c;cx.fillRect(2+o.x*m,2+o.y*m,4,4)};
 dot(P,"#3f8");cx.strokeStyle="#3f8";cx.beginPath();cx.moveTo(4+P.x*m,4+P.y*m);cx.lineTo(4+P.x*m+Math.cos(P.a)*10,4+P.y*m+Math.sin(P.a)*10);cx.stroke();
 bots.forEach(b=>b.hp>0&&los(P,b)&&dot(b,"#f44"));if(core)dot(core,"#fd3");
 const text=(t,x,y,s=16,c="#fff",al="center")=>{cx.font=`bold ${s}px system-ui`;cx.textAlign=al;cx.fillStyle=c;cx.fillText(t,x,y)};
 text(`${win} : ${lose}   ⏱${Math.ceil(Math.max(0,clock))}`,W/2,22,18,core?"#ff8a5c":"#fff");
 text(`❤ ${Math.ceil(P.hp)}`,140,H-10,22);text(P.reload?"장전 중":`${P.ammo}/25`,W*.53,H-10,22);
 feed.forEach((k,i)=>text(k.t,W-8,100+i*16,12,"#fff","right"));
 if(msgT>0)text(msg,W/2,70,22,"#ffd23f");
 if(!core&&inSite())text(planting?`설치 중 ${Math.round(planting/3*100)}%`:"멈춰서 [설치] 누르고 있기",W/2,H/2+40,15);
 if(core&&core.defuse>0)text("적이 해제 중!",W/2,95,16,"#f66");
}
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;update(dt);if(root){draw();raf=requestAnimationFrame(loop)}}

function look(dx,dy){const k=opt.sens*(seen?.6:1);P.a+=dx*.005*k;P.pitch=Math.max(-100,Math.min(100,P.pitch-dy*.7*k))}
const kd=e=>{keys[e.code]=true;if(e.code==="KeyR")reload();if(e.code==="KeyQ")ability("dash");if(e.code==="KeyE")ability("smoke");if(e.code==="KeyC")ability("heal")};
const ku=e=>{keys[e.code]=false};
const mm=e=>{if(document.pointerLockElement===cv)look(e.movementX*.5,e.movementY*.5)};
const mu=()=>{if(document.pointerLockElement)firing=false};
function button(label,style,down,up){
 const b=document.createElement("button");b.textContent=label;b.style.cssText="position:absolute;margin:0;padding:14px;opacity:.75;touch-action:none;user-select:none;"+style;
 let px,py;
 b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);px=e.clientX;py=e.clientY;down()};
 b.onpointermove=e=>{if(px!==undefined&&label==="🔥"){look(e.clientX-px,e.clientY-py);px=e.clientX;py=e.clientY}};
 b.onpointerup=b.onpointercancel=()=>{px=undefined;up&&up()};
 root.append(b);
}
function start(o){
 opt=o;D=DIFF[o.diff]||DIFF.normal;opt.touch=navigator.maxTouchPoints>0;opt.img=new Image();opt.img.src=o.gun.img;joy=null;hurt=marker=seen=0;sound(440,.1,"sine",.05,880);
 round=win=lose=kills=earn=0;keys={};move={x:0,y:0};firing=false;
 root=document.createElement("div");root.id="fps";root.style.cssText="position:fixed;inset:0;background:#000;z-index:5;touch-action:none;user-select:none";
 cv=document.createElement("canvas");cv.width=W;cv.height=H;cv.style.cssText="width:100%;height:100%;object-fit:contain";cx=cv.getContext("2d");root.append(cv);
 const touches={};
 cv.onpointerdown=e=>{
  if(e.pointerType==="mouse"){if(document.pointerLockElement!==cv){cv.requestPointerLock?.();return}firing=true;return}
  cv.setPointerCapture(e.pointerId);touches[e.pointerId]={x:e.clientX,y:e.clientY,left:e.clientX<innerWidth*.45};if(touches[e.pointerId].left)joy={x:e.clientX,y:e.clientY};
 };
 cv.onpointermove=e=>{const t=touches[e.pointerId];if(!t)return;const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(t.left){const l=Math.max(45,Math.hypot(dx,dy));move={x:dx/l,y:dy/l}}else{look(dx,dy);t.x=e.clientX;t.y=e.clientY}};
 cv.onpointerup=cv.onpointercancel=e=>{if(touches[e.pointerId]?.left){move={x:0,y:0};joy=null}delete touches[e.pointerId];if(e.pointerType==="mouse")firing=false};
 button("🔥","right:24px;bottom:90px;width:104px;height:104px;border-radius:50%;font-size:38px",()=>firing=true,()=>firing=false);
 button("장전","right:150px;bottom:40px;padding:20px",reload);
 button("설치","right:40px;bottom:216px;padding:20px",()=>keys.plant=true,()=>keys.plant=false);
 button("💨대시","right:24px;top:64px",()=>ability("dash"));
 button("🌫연막","right:120px;top:64px",()=>ability("smoke"));
 button("✚회복","right:216px;top:64px",()=>ability("heal"));
 button("✕","right:8px;top:8px;padding:8px 14px",finish);
 root.oncontextmenu=e=>e.preventDefault();
 document.body.append(root);
 if(navigator.maxTouchPoints>0)root.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
 addEventListener("keydown",kd);addEventListener("keyup",ku);addEventListener("mousemove",mm);addEventListener("mouseup",mu);
 newRound();last=performance.now();raf=requestAnimationFrame(loop);
}
function finish(){
 if(!root)return;cancelAnimationFrame(raf);
 removeEventListener("keydown",kd);removeEventListener("keyup",ku);removeEventListener("mousemove",mm);removeEventListener("mouseup",mu);
 document.exitPointerLock?.();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});root.remove();root=null;
 const won=win>=3;if(won)earn+=Math.round(300*D.pay);
 opt.done({won,win,lose,kills,earn});
}
return{start,MAP};
})();
