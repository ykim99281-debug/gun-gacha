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
 round++;P={...SPAWN,a:-.15,pitch:0,hp:100,ammo:25,reload:0,cool:0,dash:1,smoke:1,heal:1,dashT:0};
 bots=POSTS.map(([x,y])=>({x,y,hp:100,post:{x,y},see:0,cool:0,alert:null,hit:0}));
 smokes=[];core=null;planting=0;phase="buy";clock=4;say("라운드 "+round+" 준비",4);
}
function endRound(ok,why){
 if(phase==="over")return;phase="over";clock=3;
 if(ok){win++;earn+=100}else lose++;
 say((ok?"라운드 승리":"라운드 패배")+" · "+why,3);
}
function shoot(){
 if(phase!=="live"&&phase!=="planted")return;
 if(P.cool>0||P.reload>0)return;
 if(P.ammo<=0){reload();return}
 P.ammo--;P.cool=.16;flash=.06;
 let best=null,bd=1e9;
 for(const b of bots){if(b.hp<=0)continue;b.alert=b.alert||{x:P.x,y:P.y};
  const s=project(b);if(!s||s.d>=bd)continue;
  if(Math.abs(W/2-s.sx)<s.h*.2&&H/2>s.top&&H/2<s.top+s.h&&los(P,b)){best={b,s};bd=s.d}}
 if(best){const {b,s}=best,head=H/2<s.top+s.h*.3,d=(18+opt.gun.dmg*.5)*(head?3:1);
  b.hp-=d;b.hit=.12;
  if(b.hp<=0){kills++;earn+=30;say(head?"헤드샷!":"처치",1)}}
 P.pitch=Math.min(100,P.pitch+3); // 반동
}
function reload(){if(!P.reload&&P.ammo<25)P.reload=1.4}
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
 msgT-=dt;flash-=dt;
 if(phase==="buy"){if((clock-=dt)<=0){phase="live";clock=90;say("구역 A에 코어를 설치해",3)}return}
 if(phase==="over"){if((clock-=dt)<=0){if(win>=3||lose>=3)finish();else newRound()}return}
 clock-=dt;P.cool-=dt;
 if(P.reload>0&&(P.reload-=dt)<=0){P.reload=0;P.ammo=25}
 if(firing)shoot();
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-move.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+move.x;
 const l=Math.max(1,Math.hypot(f,r));f/=l;r/=l;
 let sp=2.8*dt;if(P.dashT>0){P.dashT-=dt;sp=11*dt;if(!f&&!r)f=1}
 const c=Math.cos(P.a),s=Math.sin(P.a);walk(P,(c*f-s*r)*sp,(s*f+c*r)*sp);
 P.pitch*=1-Math.min(1,dt*2);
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
   if(b.see>.65&&b.cool<=0){b.cool=.55+Math.random()*.4;if(Math.random()<.7-d*.035){P.hp-=11;say("피격!",.3)}}
  }else{b.see=0;
   const goal=core||b.alert||b.post;
   if(core&&dist(b,core)<.7){defusing=true}
   else if(dist(b,goal)>.3){const n=path(b,goal),m=Math.max(.001,dist(b,n));walk(b,(n.x-b.x)/m*1.5*dt,(n.y-b.y)/m*1.5*dt)}
   else b.alert=null;
  }
 }
 if(core){core.defuse=defusing?core.defuse+dt:0}
 if(P.hp<=0){P.hp=0;endRound(false,"쓰러짐")}
 else if(bots.every(b=>b.hp<=0))endRound(true,"적 전멸");
 else if(core&&core.defuse>=5)endRound(false,"코어 해제당함");
 else if(clock<=0)endRound(!!core,core?"코어 폭발":"시간 초과");
}

function project(o){
 const dx=o.x-P.x,dy=o.y-P.y;let a=Math.atan2(dy,dx)-P.a;a=Math.atan2(Math.sin(a),Math.cos(a));
 if(Math.abs(a)>FOV)return null;
 const d=Math.hypot(dx,dy)*Math.cos(a);if(d<.2)return null;
 const f=W/2/Math.tan(FOV/2),wh=f/d,hor=H/2+P.pitch,h=wh*.8;
 return{sx:W/2+Math.tan(a)*f,d,h,top:hor+wh/2-h,wh,hor};
}
function draw(){
 const hor=H/2+P.pitch,f=W/2/Math.tan(FOV/2);
 cx.fillStyle="#1b2638";cx.fillRect(0,0,W,hor);cx.fillStyle="#3a332d";cx.fillRect(0,hor,W,H-hor);
 for(let i=0;i<W;i+=2){
  const a=P.a+Math.atan((i-W/2)/f),rx=Math.cos(a),ry=Math.sin(a);
  let mx=P.x|0,my=P.y|0,side=0;const ddx=Math.abs(1/rx),ddy=Math.abs(1/ry),sx=rx<0?-1:1,sy=ry<0?-1:1;
  let tx=(rx<0?P.x-mx:mx+1-P.x)*ddx,ty=(ry<0?P.y-my:my+1-P.y)*ddy,t=0;
  for(let k=0;k<64;k++){if(tx<ty){t=tx;tx+=ddx;mx+=sx;side=0}else{t=ty;ty+=ddy;my+=sy;side=1}if(wall(mx,my))break}
  const d=t*Math.cos(a-P.a),h=f/d,sh=Math.max(.25,1-d/18);z[i]=z[i+1]=d;
  const site=mx>=SITE.x-1&&my<=SITE.y+SITE.h;
  const col=site?[190,120,70]:[90,130,150];
  cx.fillStyle=`rgb(${col.map(v=>v*sh*(side?.75:1)|0)})`;cx.fillRect(i,hor-h/2,2,h);
 }
 const things=[...bots.filter(b=>b.hp>0).map(o=>({o,t:"bot"})),...smokes.map(o=>({o,t:"smoke"})),...(core?[{o:core,t:"core"}]:[])];
 things.map(x=>({...x,s:project(x.o)})).filter(x=>x.s).sort((a,b)=>b.s.d-a.s.d).forEach(({o,t,s})=>{
  const w=t==="smoke"?s.wh*2.2:t==="core"?s.wh*.3:s.h*.4,x0=s.sx-w/2;
  cx.save();cx.beginPath();
  for(let i=Math.max(0,x0|0)&~1;i<Math.min(W,x0+w);i+=2)if(z[i]>s.d)cx.rect(i,0,2,H);
  cx.clip();
  if(t==="bot"){
   cx.fillStyle=o.hit>0?"#fff":"#c3364a";cx.fillRect(x0,s.top+s.h*.28,w,s.h*.42);
   cx.fillStyle=o.hit>0?"#fff":"#2b2f3a";cx.fillRect(x0+w*.12,s.top+s.h*.7,w*.3,s.h*.3);cx.fillRect(x0+w*.58,s.top+s.h*.7,w*.3,s.h*.3);
   cx.fillStyle=o.hit>0?"#fff":"#e8b48c";cx.beginPath();cx.arc(s.sx,s.top+s.h*.15,s.h*.13,0,7);cx.fill();
   cx.fillStyle="#f33";cx.fillRect(x0,s.top-6,w*Math.max(0,o.hp)/100,3);
  }else if(t==="smoke"){cx.globalAlpha=.85;cx.fillStyle="#9fb0c4";cx.beginPath();cx.arc(s.sx,s.hor,w/2,0,7);cx.fill()}
  else{cx.fillStyle=performance.now()%600<300?"#ffd23f":"#ff5a3c";cx.fillRect(x0,s.hor+s.wh/2-w,w,w)}
  cx.restore();
 });
 // 총
 const im=opt.img,bob=P.reload?60:flash>0?8:0;
 if(im.complete)cx.drawImage(im,W*.6,H-70+bob,140,140*im.height/im.width);
 if(flash>0){cx.fillStyle="#ffd23f";cx.beginPath();cx.arc(W*.57,H-70,12,0,7);cx.fill()}
 cx.fillStyle="#3f8";cx.fillRect(W/2-1,H/2-9,2,6);cx.fillRect(W/2-1,H/2+3,2,6);cx.fillRect(W/2-9,H/2-1,6,2);cx.fillRect(W/2+3,H/2-1,6,2);
 // 미니맵
 const m=5;cx.fillStyle="#000a";cx.fillRect(4,4,24*m,16*m);cx.fillStyle="#c77b3055";cx.fillRect(4+SITE.x*m,4+SITE.y*m,SITE.w*m,SITE.h*m);
 cx.fillStyle="#678";MAP.forEach((row,y)=>[...row].forEach((ch,x)=>ch==="#"&&cx.fillRect(4+x*m,4+y*m,m,m)));
 const dot=(o,c)=>{cx.fillStyle=c;cx.fillRect(2+o.x*m,2+o.y*m,4,4)};
 dot(P,"#3f8");cx.strokeStyle="#3f8";cx.beginPath();cx.moveTo(4+P.x*m,4+P.y*m);cx.lineTo(4+P.x*m+Math.cos(P.a)*10,4+P.y*m+Math.sin(P.a)*10);cx.stroke();
 bots.forEach(b=>b.hp>0&&los(P,b)&&dot(b,"#f44"));if(core)dot(core,"#fd3");
 const text=(t,x,y,s=16,c="#fff",al="center")=>{cx.font=`bold ${s}px system-ui`;cx.textAlign=al;cx.fillStyle=c;cx.fillText(t,x,y)};
 text(`${win} : ${lose}   ⏱${Math.ceil(Math.max(0,clock))}`,W/2,22,18,core?"#ff8a5c":"#fff");
 text(`❤ ${Math.ceil(P.hp)}`,140,H-10,22);text(P.reload?"장전 중":`${P.ammo}/25`,W*.53,H-10,22);
 if(msgT>0)text(msg,W/2,70,22,"#ffd23f");
 if(!core&&inSite())text(planting?`설치 중 ${Math.round(planting/3*100)}%`:"멈춰서 [설치] 누르고 있기",W/2,H/2+40,15);
 if(core&&core.defuse>0)text("적이 해제 중!",W/2,95,16,"#f66");
}
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;update(dt);if(root){draw();raf=requestAnimationFrame(loop)}}

function look(dx,dy){P.a+=dx*.006;P.pitch=Math.max(-100,Math.min(100,P.pitch-dy*.8))}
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
 opt=o;opt.img=new Image();opt.img.src=o.gun.img;
 round=win=lose=kills=earn=0;keys={};move={x:0,y:0};firing=false;
 root=document.createElement("div");root.id="fps";root.style.cssText="position:fixed;inset:0;background:#000;z-index:5;touch-action:none;user-select:none";
 cv=document.createElement("canvas");cv.width=W;cv.height=H;cv.style.cssText="width:100%;height:100%;object-fit:contain";cx=cv.getContext("2d");root.append(cv);
 const touches={};
 cv.onpointerdown=e=>{
  if(e.pointerType==="mouse"){if(document.pointerLockElement!==cv){cv.requestPointerLock?.();return}firing=true;return}
  cv.setPointerCapture(e.pointerId);touches[e.pointerId]={x:e.clientX,y:e.clientY,left:e.clientX<innerWidth/2};
 };
 cv.onpointermove=e=>{const t=touches[e.pointerId];if(!t)return;const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(t.left){move={x:Math.max(-1,Math.min(1,dx/50)),y:Math.max(-1,Math.min(1,dy/50))}}else{look(dx,dy);t.x=e.clientX;t.y=e.clientY}};
 cv.onpointerup=cv.onpointercancel=e=>{if(touches[e.pointerId]?.left)move={x:0,y:0};delete touches[e.pointerId];if(e.pointerType==="mouse")firing=false};
 button("🔥","right:24px;bottom:90px;width:84px;height:84px;border-radius:50%;font-size:30px",()=>firing=true,()=>firing=false);
 button("장전","right:130px;bottom:30px",reload);
 button("설치","right:24px;bottom:200px",()=>keys.plant=true,()=>keys.plant=false);
 button("💨대시","right:24px;top:64px",()=>ability("dash"));
 button("🌫연막","right:120px;top:64px",()=>ability("smoke"));
 button("✚회복","right:216px;top:64px",()=>ability("heal"));
 button("✕","right:8px;top:8px;padding:8px 14px",finish);
 document.body.append(root);
 addEventListener("keydown",kd);addEventListener("keyup",ku);addEventListener("mousemove",mm);addEventListener("mouseup",mu);
 newRound();last=performance.now();raf=requestAnimationFrame(loop);
}
function finish(){
 if(!root)return;cancelAnimationFrame(raf);
 removeEventListener("keydown",kd);removeEventListener("keyup",ku);removeEventListener("mousemove",mm);removeEventListener("mouseup",mu);
 document.exitPointerLock?.();root.remove();root=null;
 const won=win>=3;if(won)earn+=300;
 opt.done({won,win,lose,kills,earn});
}
return{start,MAP};
})();
