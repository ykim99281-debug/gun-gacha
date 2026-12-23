// 코어 브레이크: 1인칭 전술 슈팅 (규칙과 HUD, 3D는 r3d.js)
const FPS=(()=>{
const MAPS=[
 {name:"부두",sky:"#1b2547",floor:"#4a4038",wall:"#55788a",siteWall:"#a5704a",tower:"#2a3350",posts:[[18.5,2.5],[18.5,8.5],[13,4],[13.5,10.5],[5,3]],map:[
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
"########################"]},
 {name:"연구소",sky:"#241433",floor:"#3a3f4c",wall:"#7b7f96",siteWall:"#8a5a78",tower:"#322347",posts:[[18.5,3.5],[21.5,8.5],[14.5,2.5],[13.5,9.5],[4.5,4.5]],map:[
"########################",
"#..........#...........#",
"#..........#...........#",
"#...####...#....#..#...#",
"#......#...............#",
"#......#...#...........#",
"###....#...#####..######",
"#..........#...........#",
"#....##....#...........#",
"#....##........##......#",
"#..............##..##..#",
"######..####...........#",
"#..........#.....#.....#",
"#...##.................#",
"#......................#",
"########################"]}];
MAPS.push({name:"사막",sky:"#3b2740",floor:"#8a6a45",wall:"#b58a5a",siteWall:"#a4553f",tower:"#5a3d33",posts:[[18.5,2.5],[20.5,7.5],[14.5,3.5],[12.5,10.5],[5.5,4.5]],map:[
"########################",
"#...........#..........#",
"#...........#..........#",
"#..####.....#.....#....#",
"#..#...................#",
"#..#.......##.......####",
"#..........##..........#",
"####...#........###....#",
"#......#...............#",
"#......####.......#....#",
"#.................#....#",
"#...##.......##...#....#",
"#...##.......##........#",
"#........#.............#",
"#........#.............#",
"########################"]});
MAPS.forEach(m=>m.site={x:16,y:1,w:7,h:5});
let def=false,eplant=0,musicT=0,beat=0,shots=0,hits=0,defuseBtn;
const TARGET={x:18.5,y:2.5};
let MAP=MAPS[0].map,POSTS=MAPS[0].posts,glc,heads=0;
const W=640,H=360,SITE={x:16,y:1,w:7,h:5},SPAWN={x:2.5,y:14};
const DIFF={easy:{n:4,react:1.2,hit:.4,dmg:7,cd:1,spd:1.1,pay:.7},normal:{n:5,react:.8,hit:.55,dmg:9,cd:.75,spd:1.5,pay:1},hard:{n:5,react:.45,hit:.72,dmg:12,cd:.55,spd:1.9,pay:1.6}};
const AGENTS={
 gale:{name:"질풍",desc:"돌파형",skills:["dash","smoke","heal"]},
 bastion:{name:"철벽",desc:"방어형",skills:["shield","smoke","heal"]},
 hawk:{name:"매눈",desc:"정찰형",skills:["scan","flash","dash"]},
 blaze:{name:"폭염",desc:"공격형",skills:["nade","flash","heal"]}};
const SKILL={dash:"대시",smoke:"연막",heal:"회복",shield:"방벽",scan:"정찰",flash:"섬광",nade:"수류탄"},ICON={dash:"💨",smoke:"🌫",heal:"✚",shield:"🛡",scan:"👁",flash:"✨",nade:"💣"};
const ALLY=["솔개","반달"];
let A,allies=[],nades=[],scanT=0,blind=0;
const NAMES=["까마귀","늑대","살모사","독수리","하이에나"];
const KIND={"권총":[12,.22,1,"보조"],"리볼버":[6,.45,1.7,"강타"],"기관단총":[30,.09,.65,"연사"],"돌격소총":[25,.13,1,"균형"],"소총":[25,.16,1.1,"균형"],"산탄총":[7,.7,2.4,"근거리"],"저격총":[5,1.1,3,"장거리"],"에너지건":[30,.11,1,"에너지"],"신화총":[35,.1,1.15,"신화"]};
let FOV=1.15,ads=false,credits=0,ult=0,strike=null,panel=null,K;
const bodyDmg=g=>Math.round((18+g.dmg*.5)*(KIND[g.type]||KIND["소총"])[2]*(1+.08*((s.up||{})[g.id]||0)));
function equip(g){opt.gun=g;K=KIND[g.type]||KIND["소총"];opt.img=new Image();opt.img.src=g.img;if(P){P.ammo=K[0];P.reload=0}}
function closeShop(){panel?.remove();panel=null}
function shop(){
 closeShop();document.exitPointerLock?.();firing=false;
 panel=document.createElement("div");panel.style.cssText="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92%,560px);max-height:84%;overflow:auto;background:#0f1923ee;border:1px solid #ff4655aa;padding:10px;text-align:center;color:#ece8e1";
 const add=(html,on,sel,off)=>{const b=document.createElement("button");b.innerHTML=html;b.disabled=!!off;b.style.cssText="background:"+(sel?"#17e5b4":"#1f2b36")+";color:"+(sel?"#000":"#fff")+";border-radius:4px;font-size:12px;padding:8px;vertical-align:top";b.onclick=on;panel.append(b)};
 panel.innerHTML=`<b>구매 단계</b> · 💳 ${credits}<br>`;
 for(const g of opt.loadout)add(`<img src="${g.img}" style="width:90px;height:36px;object-fit:contain"><br>${g.name}<br>${g.type} · ${bodyDmg(g)}`,()=>{equip(g);shop()},g===opt.gun);
 panel.append(document.createElement("br"));
 for(const [name,v,cost] of [["경량 방어구",25,400],["중량 방어구",50,1000]])add(`🛡 ${name}<br>💳${cost}`,()=>{credits-=cost;P.armor=v;shop()},P.armor===v,P.armor>=v||credits<cost);
 add("<b>준비 완료 ▶</b>",()=>{clock=0});
 root.append(panel);
}
let pops=[],streak=0,streakT=0,shake=0,stepT=0,frame=0,D,feed=[],marker=0,hurt=0,hurtA=0,joy=null,seen=0,ac;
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
 round++;P={...SPAWN,a:-.15,pitch:0,recoil:0,armor:P&&P.hp>0?P.armor:0,hp:100,ammo:K[0],reload:0,cool:0,dash:1,smoke:1,heal:1,shield:1,scan:1,flash:1,nade:1,dashT:0};
 allies=ALLY.map((n,i)=>({name:n,x:SPAWN.x+i,y:SPAWN.y-(i?0:1),hp:100,max:100,ally:true,see:0,cool:0,hit:0,flash:0}));nades=[];scanT=0;blind=0;
 bots=POSTS.slice(0,D.n).map(([x,y],i)=>{const t=i===1?{tag:"돌격 ",hp:70,spd:1.7,dmg:.8}:i===3?{tag:"중장 ",hp:180,spd:.7,dmg:1.3}:{tag:"",hp:100,spd:1,dmg:1};return{name:t.tag+NAMES[i],x,y,hp:t.hp,max:t.hp,spd:t.spd,pow:t.dmg,post:{x,y},see:0,cool:0,alert:null,hit:0,stun:0}});
 pops=[];streak=0;
 def=round>2;eplant=0;
 if(def){Object.assign(P,{x:POSTS[0][0],y:POSTS[0][1],a:2.4});
  allies.forEach((m,i)=>{m.x=POSTS[i+1][0];m.y=POSTS[i+1][1]});
  bots.forEach((b,i)=>{b.x=2.5+i;b.y=14.4;b.post={...TARGET}})}
 if(defuseBtn)defuseBtn.textContent=def?"해제":"설치";
 smokes=[];feed=[];core=null;if(P)P.pitch=0;planting=0;phase="buy";clock=12;strike=null;ads=false;say("라운드 "+round+(def?" · 수비":" · 공격")+(round===3?" (공수 교대)":""),3);shop();
}
function endRound(ok,why){
 if(phase==="over")return;phase="over";clock=3;
 credits=Math.min(9000,credits+(ok?3000:1900));
 if(ok){win++;earn+=Math.round(100*D.pay);sound(520,.5,"triangle",.15,1040)}else{lose++;sound(300,.6,"sawtooth",.1,80)}
 say((ok?"라운드 승리":"라운드 패배")+" · "+why,3);
}
function shoot(){
 if(phase!=="live"&&phase!=="planted")return;
 if(P.cool>0||P.reload>0)return;
 if(P.ammo<=0){reload();return}
 P.ammo--;shots++;P.cool=K[1];flash=.06;sound(160+(Math.min(5,opt.gun.no/20|0))*90,.12);
 let best=null,bd=1e9;
 {let x=P.x,y=P.y;for(let i=0;i<160;i++){const nx=x+Math.cos(P.a)*.1,ny=y+Math.sin(P.a)*.1;if(wall(nx,ny))break;x=nx;y=ny}
  R3.tracer([P.x+Math.cos(P.a+.5)*.25,.42,P.y+Math.sin(P.a+.5)*.25],[x,.5+(P.pitch+P.recoil)*Math.hypot(x-P.x,y-P.y)/490,y])}
 for(const b of bots){if(b.hp<=0)continue;if(dist(P,b)<9)b.alert=b.alert||{x:P.x,y:P.y};
  const s=project(b);if(!s||s.d>=bd)continue;
  if(Math.abs(W/2-s.sx)<s.h*.24&&H/2>s.top&&H/2<s.top+s.h&&los(P,b)){best={b,s};bd=s.d}}
 if(best){const {b,s}=best,head=H/2<s.top+s.h*.3,fall=opt.gun.type==="산탄총"?Math.max(.3,1-s.d/10):1,d=bodyDmg(opt.gun)*fall*(head?3:1);
  hits++;b.hp-=d;b.hit=.12;pops.push({x:b.x,y:b.y,v:Math.round(d),head,t:.7});R3.spark(b.x,head?.66:.45,b.y,head?0xffd23f:0xff6070);marker=head?.25:.15;sound(head?1400:900,.06,"sine",.15,head?900:700);
  if(b.hp<=0)killed(b,opt.gun.name,head)}
 P.recoil=Math.min(24,P.recoil+(ads?2:4)); // 반동
}
function killed(b,how,head){kills++;if(head)heads++;R3.spark(b.x,.5,b.y,0xff4655,16);ult=Math.min(5,ult+1);credits=Math.min(9000,credits+200);earn+=Math.round(30*D.pay);feed.push({t:`${opt.nick} [${how}${head?" ◎":""}] ${b.name}`,l:5});streak=streakT>0?streak+1:1;streakT=5;
 const call=["","처치","더블 킬!","트리플 킬!","쿼드라 킬!","에이스!"][Math.min(5,streak)];say((head?"헤드샷 · ":"")+call,1.4);
 for(let i=0;i<Math.min(5,streak);i++)setTimeout(()=>sound(520*Math.pow(1.19,i),.14,"triangle",.12,520*Math.pow(1.19,i)),i*70)}
function reload(){if(!P.reload&&P.ammo<K[0]){P.reload=1.2;sound(240,.15,"triangle",.1,480)}}
function ability(k){
 if(phase!=="live"&&phase!=="planted")return;
 if(k==="ult"){if(ult<5||strike)return;ult=0;let x=P.x,y=P.y;for(let i=0;i<60;i++){const nx=x+Math.cos(P.a)*.1,ny=y+Math.sin(P.a)*.1;if(wall(nx,ny))break;x=nx;y=ny}strike={x,y,t:1.2};say("궤도 타격!",1.2);sound(200,1.2,"sawtooth",.1,1600);return}
 if(!P[k]||!A.skills.includes(k))return;
 if(k==="heal"&&P.hp>=100)return;
 P[k]=0;
 if(k==="dash"){P.dashT=.18;sound(600,.2,"sawtooth",.08,150)}
 if(k==="heal"){P.hp=Math.min(100,P.hp+60);sound(500,.35,"sine",.12,1000)}
 if(k==="shield"){P.armor=50;say("방벽 전개",1.2);sound(300,.35,"square",.07,700)}
 if(k==="scan"){scanT=6;say("적 위치 포착",1.2);sound(900,.5,"sine",.12,1800)}
 if(k==="flash"){blind=.25;let n=0;for(const b of bots)if(b.hp>0&&dist(P,b)<9&&los(P,b)){b.stun=3;b.see=0;n++}say(n?n+"명 섬광!":"섬광 빗나감",1.2);sound(2000,.4,"sine",.12,300)}
 if(k==="smoke"||k==="nade"){let x=P.x,y=P.y;for(let i=0;i<(k==="nade"?45:40);i++){const nx=x+Math.cos(P.a)*.1,ny=y+Math.sin(P.a)*.1;if(wall(nx,ny))break;x=nx;y=ny}
  if(k==="smoke")smokes.push({x,y,t:10});else{nades.push({x,y,t:.8});sound(350,.2,"triangle",.1,200)}}
}
const inSite=()=>P.x>=SITE.x&&P.x<SITE.x+SITE.w&&P.y>=SITE.y&&P.y<SITE.y+SITE.h;

function update(dt){
 if(opt.bgm&&(musicT-=dt)<=0){musicT=phase==="planted"?.24:.42;const n=[55,55,65.4,55,73.4,65.4,49,49][beat%8];sound(n,.3,"triangle",.09,n*.98);if(beat%2)sound(n*4,.08,"square",.012,n*4);if(beat%8===0)sound(n*6,.6,"sine",.03,n*6);beat++}
 msgT-=dt;flash-=dt;streakT-=dt;shake-=dt;pops=pops.filter(q=>(q.t-=dt)>0);marker-=dt;hurt-=dt;feed=feed.filter(k=>(k.l-=dt)>0);
 if(phase==="buy"){if((clock-=dt)<=0){closeShop();phase="live";clock=90;say(def?"적의 코어 설치를 막아":"구역 A에 코어를 설치해",3)}return}
 if(phase==="over"){if((clock-=dt)<=0){if(win>=3||lose>=3)finish();else newRound()}return}
 clock-=dt;P.cool-=dt;
 if(P.reload>0&&(P.reload-=dt)<=0){P.reload=0;P.ammo=K[0]}
 FOV+=((ads?(opt.gun.type==="저격총"?.4:.75):1.15)-FOV)*Math.min(1,dt*12);
 if(strike&&(strike.t-=dt)<=0){sound(70,.8,"sawtooth",.25,20);for(const b of bots)if(b.hp>0&&dist(b,strike)<2.6){b.hp=0;killed(b,"궤도 타격")}flash=.06;R3.spark(strike.x,.3,strike.y,0xffb347,60);strike=null}
 // 조준 보정과 자동 발사
 let near=null,na=1;
 for(const b of bots){if(b.hp<=0)continue;const s=project(b);if(!s||!los(P,b))continue;const a=Math.atan2(b.y-P.y,b.x-P.x)-P.a,d=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(d)<Math.abs(na)){na=d;near={s}}}
 if(near&&opt.touch&&(firing||opt.auto)&&Math.abs(na)<.12)P.a+=na*Math.min(1,dt*6);
 const on=near&&Math.abs(W/2-near.s.sx)<near.s.h*.2&&H/2>near.s.top&&H/2<near.s.top+near.s.h;
 seen=on?seen+dt:0;
 if(firing||(opt.auto&&seen>.12))shoot();
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-move.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+move.x;
 const l=Math.max(1,Math.hypot(f,r));f/=l;r/=l;
 let sp=(ads?1.6:3)*dt;if(P.dashT>0){P.dashT-=dt;sp=11*dt;if(!f&&!r)f=1}
 if((f||r)&&(stepT-=dt)<=0){stepT=.34;sound(85,.07,"triangle",.07,45)}
 const c=Math.cos(P.a),s=Math.sin(P.a);walk(P,(c*f-s*r)*sp,(s*f+c*r)*sp);
 P.recoil*=1-Math.min(1,dt*8);
 smokes=smokes.filter(m=>(m.t-=dt)>0);
 scanT-=dt;blind-=dt;
 nades=nades.filter(n=>{if((n.t-=dt)>0)return true;sound(80,.5,"sawtooth",.22,25);R3.spark(n.x,.2,n.y,0xffb347,40);shake=.25;
  for(const b of bots)if(b.hp>0&&dist(b,n)<1.8&&los(n,b)){b.hp-=110;b.hit=.2;pops.push({x:b.x,y:b.y,v:110,head:false,t:.7});if(b.hp<=0)killed(b,"수류탄")}return false});
 for(const m of allies){
  if(m.hp<=0)continue;m.hit-=dt;m.cool-=dt;m.flash-=dt;
  const foe=bots.filter(b=>b.hp>0&&dist(m,b)<11&&los(m,b)).sort((a,b)=>dist(m,a)-dist(m,b))[0];
  if(foe){m.face=foe;if((m.see+=dt)>.8&&m.cool<=0){m.cool=.8+Math.random()*.4;m.flash=.09;R3.tracer([m.x,.4,m.y],[foe.x,.45,foe.y],0x50e6dc);
    if(Math.random()<.45){foe.hp-=22;foe.hit=.12;foe.alert={x:m.x,y:m.y};if(foe.hp<=0){feed.push({t:`${m.name} ▸ ${foe.name}`,l:5})}}}}
  else{m.see=0;const goal=core||P;m.face=goal;if(dist(m,goal)>1.6){const n=path(m,goal),d=Math.max(.001,dist(m,n));walk(m,(n.x-m.x)/d*1.9*dt,(n.y-m.y)/d*1.9*dt)}}
 }
 if(def&&core){
  if((keys.KeyF||keys.plant)&&dist(P,core)<1.3&&!f&&!r){if((planting+=dt)>=5){ult=Math.min(5,ult+1);endRound(true,"코어 해제");return}}
  else planting=0;
 }
 if(!def&&!core){
  if((keys.KeyF||keys.plant)&&inSite()&&!f&&!r){if((planting+=dt)>=3){ult=Math.min(5,ult+1);credits+=300;core={x:P.x,y:P.y,defuse:0};phase="planted";clock=25;planting=0;say("코어 설치 완료! 지켜!",3)}}
  else planting=0;
 }
 let defusing=false;
 for(const b of bots){
  if(b.hp<=0)continue;b.hit-=dt;b.cool-=dt;b.flash-=dt;
  if((b.stun-=dt)>0)continue;
  const T=[P,...allies].filter(t=>t.hp>0&&dist(t,b)<13&&los(b,t)).sort((x,y)=>dist(x,b)-dist(y,b))[0];
  if(T){const d=dist(T,b);b.alert={x:T.x,y:T.y};b.face=T;b.see+=dt;
   if(b.see>D.react&&b.cool<=0){b.cool=D.cd+Math.random()*.4;b.flash=.09;R3.tracer([b.x,.4,b.y],[T.x+(Math.random()-.5)*.4,.45,T.y+(Math.random()-.5)*.4],0xff6070);sound(110,.1,"sawtooth",.05);
    if(Math.random()<D.hit-d*.025){const hitDmg=D.dmg*b.pow;
     if(T===P){const soak=Math.min(P.armor,hitDmg*.66);P.armor-=soak;P.hp-=hitDmg-soak;shake=.18;hurt=.6;hurtA=Math.atan2(b.y-P.y,b.x-P.x);sound(90,.15,"sine",.2,40)}
     else{T.hp-=hitDmg*1.3;T.hit=.12;if(T.hp<=0)feed.push({t:`${b.name} ▸ ${T.name}`,l:5})}}}
  }else{b.see=0;
   const goal=core||b.alert||b.post;b.face=goal;
   if(!def&&core&&dist(b,core)<.7){defusing=true}
   else if(def&&!core&&dist(b,TARGET)<1.3){if((eplant+=dt)>=3){core={x:b.x,y:b.y,defuse:0};phase="planted";clock=25;planting=0;say("코어가 설치됐어! 해제해!",3);sound(700,.5,"sawtooth",.12,200)}}
   else if(dist(b,goal)>.3){const n=path(b,goal),m=Math.max(.001,dist(b,n));walk(b,(n.x-b.x)/m*D.spd*b.spd*dt,(n.y-b.y)/m*D.spd*b.spd*dt)}
   else b.alert=null;
  }
 }
 if(core){core.defuse=defusing?core.defuse+dt:0;if((core.beep=(core.beep||0)-dt)<=0){core.beep=Math.max(.15,clock/25);sound(1200,.06,"sine",.08,1200)}}
 if(P.hp<=0){P.hp=0;endRound(false,"쓰러짐")}
 else if(bots.every(b=>b.hp<=0))endRound(true,"적 전멸");
 else if(core&&core.defuse>=5)endRound(false,"코어 해제당함");
 else if(clock<=0){if(def)endRound(!core,core?"코어 폭발":"방어 성공");else endRound(!!core,core?"코어 폭발":"시간 초과")}
}

function project(o){
 const dx=o.x-P.x,dy=o.y-P.y;let a=Math.atan2(dy,dx)-P.a;a=Math.atan2(Math.sin(a),Math.cos(a));
 if(Math.abs(a)>FOV)return null;
 const d=Math.hypot(dx,dy)*Math.cos(a);if(d<.2)return null;
 const f=W/2/Math.tan(FOV/2),wh=f/d,hor=H/2+P.pitch+P.recoil,h=wh*.8;
 return{sx:W/2+Math.tan(a)*f,d,h,top:hor+wh/2-h,wh,hor};
}
function draw(){
 const scope=ads&&opt.gun.type==="저격총"&&FOV<.6;
 R3.render({P,bots:[...bots,...allies],roster:bots,nades,smokes,core,strike,dt:frame,fov:FOV,hor:P.pitch+P.recoil,ads,flash,kind:opt.gun.type,color:G[opt.gun.g][0],
  move:Math.min(1,Math.hypot(move.x,move.y)+(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD?1:0)),reload:P.reload,scope});
 cx.clearRect(0,0,W,H);
 if(scope){cx.strokeStyle="#000";cx.lineWidth=300;cx.beginPath();cx.arc(W/2,H/2,300,0,7);cx.stroke();cx.fillStyle="#000";cx.fillRect(W/2,0,1,H);cx.fillRect(0,H/2,W,1)}
 const sh=shake>0?(Math.random()-.5)*8:0;glc.style.transform=`translate(${sh}px,${sh}px)`;
 for(const q of pops){const p=project(q);if(!p)continue;cx.font=`bold ${q.head?20:15}px system-ui`;cx.textAlign="center";cx.fillStyle=q.head?"#ffd23f":"#fff";cx.fillText(q.v,p.sx+14,p.top+p.h*.2-(.7-q.t)*40)}
 if(P.hp<35&&P.hp>0){cx.strokeStyle=`rgba(255,30,30,${.25+.2*Math.sin(performance.now()/150)})`;cx.lineWidth=30;cx.strokeRect(0,0,W,H)}
 if(scanT>0)for(const b of bots){const p=b.hp>0&&project(b);if(p){cx.strokeStyle="#ff4655";cx.lineWidth=2;cx.strokeRect(p.sx-p.h*.2,p.top,p.h*.4,p.h)}}
 if(blind>0){cx.fillStyle=`rgba(255,255,255,${blind*2.5})`;cx.fillRect(0,0,W,H)}
 if(hurt>0){const q=hurtA-P.a-Math.PI/2;cx.strokeStyle=`rgba(255,40,40,${hurt})`;cx.lineWidth=10;cx.beginPath();cx.arc(W/2,H/2,70,q-.4,q+.4);cx.stroke();cx.lineWidth=24;cx.strokeRect(0,0,W,H)}
 cx.fillStyle=seen?"#f55":"#3f8";cx.fillRect(W/2-1,H/2-9,2,6);cx.fillRect(W/2-1,H/2+3,2,6);cx.fillRect(W/2-9,H/2-1,6,2);cx.fillRect(W/2+3,H/2-1,6,2);
 if(marker>0){cx.strokeStyle=marker>.15?"#fd3":"#fff";cx.lineWidth=2;cx.beginPath();for(const [x,y] of [[1,1],[-1,1],[1,-1],[-1,-1]]){cx.moveTo(W/2+x*6,H/2+y*6);cx.lineTo(W/2+x*13,H/2+y*13)}cx.stroke()}
 if(joy){const k=W/cv.getBoundingClientRect().width,r=cv.getBoundingClientRect(),oy=(r.height-H/k)/2,x=(joy.x-r.left)*k,y=(joy.y-r.top-oy)*k;cx.strokeStyle="#fff6";cx.lineWidth=2;cx.beginPath();cx.arc(x,y,36,0,7);cx.stroke();cx.fillStyle="#fff8";cx.beginPath();cx.arc(x+move.x*36,y+move.y*36,14,0,7);cx.fill()}
 // 미니맵
 const m=5;cx.fillStyle="#000a";cx.fillRect(4,4,24*m,16*m);cx.fillStyle="#c77b3055";cx.fillRect(4+SITE.x*m,4+SITE.y*m,SITE.w*m,SITE.h*m);
 cx.fillStyle="#678";MAP.forEach((row,y)=>[...row].forEach((ch,x)=>ch==="#"&&cx.fillRect(4+x*m,4+y*m,m,m)));
 const dot=(o,c)=>{cx.fillStyle=c;cx.fillRect(2+o.x*m,2+o.y*m,4,4)};
 dot(P,"#3f8");cx.strokeStyle="#3f8";cx.beginPath();cx.moveTo(4+P.x*m,4+P.y*m);cx.lineTo(4+P.x*m+Math.cos(P.a)*10,4+P.y*m+Math.sin(P.a)*10);cx.stroke();
 bots.forEach(b=>b.hp>0&&(scanT>0||los(P,b))&&dot(b,"#f44"));allies.forEach(m=>m.hp>0&&dot(m,"#50e6dc"));if(core)dot(core,"#fd3");
 const text=(t,x,y,s=16,c="#fff",al="center")=>{cx.font=`bold ${s}px system-ui`;cx.textAlign=al;cx.fillStyle=c;cx.fillText(t,x,y)};
 const box=(x,y,w,h,c="#0f1923cc")=>{cx.fillStyle=c;cx.fillRect(x,y,w,h)};
 box(W/2-34,4,68,28);text(phase==="planted"?"◆ "+Math.ceil(clock):`${Math.max(0,clock)/60|0}:${String(Math.ceil(Math.max(0,clock))%60).padStart(2,"0")}`,W/2,24,16,core?"#ff4655":"#ece8e1");
 box(W/2-66,4,30,28,"#17e5b4");text(win,W/2-51,25,20,"#000");box(W/2+36,4,30,28,"#ff4655");text(lose,W/2+51,25,20);
 bots.forEach((b,i)=>box(W/2+70+i*14,12,10,12,b.hp>0?"#ff4655":"#444"));box(W/2-84,12,10,12,P.hp>0?"#17e5b4":"#444");
 box(140,H-44,110,38);text(Math.ceil(P.hp),182,H-15,28,P.hp<35?"#ff4655":"#ece8e1");text("🛡"+Math.ceil(P.armor),226,H-18,13);box(146,H-10,98*P.hp/100,3,"#17e5b4");
 box(W*.56,H-44,96,38);text(P.reload?"장전":P.ammo,W*.56+38,H-15,28);text("/"+K[0],W*.56+76,H-17,13,"#999");
 text(opt.gun.name+" · "+opt.gun.type,W*.56+48,H-50,12,"#ece8e1");
 [...A.skills.map(k=>[SKILL[k],P[k]]),[`궁 ${ult}/5`,ult>=5]].forEach(([t,on],i)=>{box(250+i*27,H-28,26,22,on?"#ece8e1":"#0f1923cc");text(t.split(" ")[0],250+i*27+13,H-13,9,on?"#000":"#777")});
 text("💳"+credits,8,100,13,"#17e5b4","left");
 feed.forEach((k,i)=>text(k.t,8,120+i*15,11,"#fff","left"));
 if(msgT>0){box(W/2-140,46,280,32);box(W/2-140,46,4,32,"#ff4655");text(msg,W/2,69,18,"#ece8e1")}
 if(!def&&!core&&inSite())text(planting?`설치 중 ${Math.round(planting/3*100)}%`:"멈춰서 [설치] 누르고 있기",W/2,H/2+40,15);
 if(def&&core&&dist(P,core)<1.3)text(planting?`해제 중 ${Math.round(planting/5*100)}%`:"멈춰서 [해제] 누르고 있기",W/2,H/2+40,15);
 if(def&&!core&&eplant>0)text("적이 설치 중!",W/2,95,16,"#f66");
 if(core&&core.defuse>0)text("적이 해제 중!",W/2,95,16,"#f66");
}
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;frame=dt;update(dt);if(root){draw();raf=requestAnimationFrame(loop)}}

function look(dx,dy){const k=opt.sens*(seen?.6:1);P.a+=dx*.005*k;P.pitch=Math.max(-100,Math.min(100,P.pitch-dy*.7*k))}
const kd=e=>{keys[e.code]=true;if(e.code==="KeyR")reload();const i=["KeyQ","KeyE","KeyC"].indexOf(e.code);if(i>=0)ability(A.skills[i]);if(e.code==="KeyX")ability("ult");if(e.code==="KeyV")ads=!ads};
const ku=e=>{keys[e.code]=false};
const mm=e=>{if(document.pointerLockElement===cv)look(e.movementX*.5,e.movementY*.5)};
const mu=()=>{if(document.pointerLockElement)firing=false};
function button(label,style,down,up){
 const b=document.createElement("button");b.textContent=label;b.style.cssText="position:absolute;margin:0;padding:14px;opacity:.75;touch-action:none;user-select:none;"+style;
 let px,py;
 b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);px=e.clientX;py=e.clientY;down()};
 b.onpointermove=e=>{if(px!==undefined&&label==="🔥"){look(e.clientX-px,e.clientY-py);px=e.clientX;py=e.clientY}};
 b.onpointerup=b.onpointercancel=()=>{px=undefined;up&&up()};
 root.append(b);return b;
}
function start(o){
 opt=o;A=AGENTS[o.agent]||AGENTS.gale;D=DIFF[o.diff]||DIFF.normal;const M=MAPS[o.map]||MAPS[0];MAP=M.map;POSTS=M.posts;heads=0;shots=hits=musicT=beat=0;opt.touch=navigator.maxTouchPoints>0;P=null;ads=false;FOV=1.15;credits=800;ult=0;equip(o.gun);joy=null;hurt=marker=seen=0;sound(440,.1,"sine",.05,880);
 round=win=lose=kills=earn=0;keys={};move={x:0,y:0};firing=false;
 root=document.createElement("div");root.id="fps";root.style.cssText="position:fixed;inset:0;background:#000;z-index:5;touch-action:none;user-select:none";
 glc=document.createElement("canvas");glc.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:contain";root.append(glc);
 cv=document.createElement("canvas");cv.width=W;cv.height=H;cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:contain";cx=cv.getContext("2d");root.append(cv);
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
 defuseBtn=button("설치","right:40px;bottom:216px;padding:20px",()=>keys.plant=true,()=>keys.plant=false);
 A.skills.forEach((k,i)=>button(ICON[k]+SKILL[k],`right:${24+i*100}px;top:128px`,()=>ability(k)));
 button("◎ 조준","right:150px;bottom:110px",()=>ads=!ads);
 button("⚡궁","right:312px;top:128px",()=>ability("ult"));
 button("✕","right:8px;top:8px;padding:8px 14px",finish);
 root.oncontextmenu=e=>e.preventDefault();
 document.body.append(root);
 if(navigator.maxTouchPoints>0)root.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
 addEventListener("keydown",kd);addEventListener("keyup",ku);addEventListener("mousemove",mm);addEventListener("mouseup",mu);
 try{R3.init(glc,M)}catch(e){finish();alert("이 기기에서 3D(WebGL)를 켤 수 없어");return}
 newRound();say(M.name+" · 라운드 1",3);last=performance.now();raf=requestAnimationFrame(loop);
}
function finish(){
 if(!root)return;cancelAnimationFrame(raf);closeShop();R3.dispose();
 removeEventListener("keydown",kd);removeEventListener("keyup",ku);removeEventListener("mousemove",mm);removeEventListener("mouseup",mu);
 document.exitPointerLock?.();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});root.remove();root=null;
 const won=win>=3;if(won)earn+=Math.round(300*D.pay);
 opt.done({won,win,lose,kills,heads,earn,acc:shots?Math.round(hits/shots*100):0});
}
return{start,MAPS,AGENTS,SKILL,ICON,bodyDmg,KIND};
})();
