// 총 데이터, 저장, 공용 화면
const G={"일반":["#9aa0aa",49.7,10],"고급":["#5fd35f",30,18],"희귀":["#4ea1ff",14,30],"영웅":["#b86bff",5,50],"전설":["#ffb020",1,90],"천상":["#9ff3ff",.3,130]};
const ADJ=[
 "낡은,녹슨,보급형,훈련용,접이식,구식,경찰용,호신용,뒷골목,사냥꾼의,묵직한,검은,짧은,숲지기의,야간,민병대,공수부대,개척자의,명사수의,할아버지의",
 "사막,정찰,돌격,전술,특공,기동,수색,야전,강습,도시,밀림,설원,해병,엄호,침투,저격수의,선봉,방패병,추적자,대장의",
 "푸른,서리,번개,파도,청룡,빙하,하늘,심해,유성,초음속,극광,수정,강철,폭풍,은빛,냉각,전자,바람,달빛,혜성",
 "보랏빛,공허,그림자,차원,중력,플라즈마,암흑,성운,마력,환영,자기장,양자,맥동,분열,특이점,흑요석,망령,심판,지배자,종말",
 "황금,태양,불사조,사자왕,제왕,용비늘,천둥신,백호,영광,화염룡,봉황,뇌신,영웅왕,패왕,빙제,천사,신성,마왕,창세,신의"].map(s=>s.split(","));
const TYPE=("리볼버,권총,권총,산탄총,기관단총,리볼버,권총,권총,기관단총,소총,권총,권총,산탄총,소총,기관단총,돌격소총,돌격소총,소총,소총,소총,"
 +"소총,".repeat(17)+"저격총,소총,소총,"
 +"소총,소총,소총,산탄총,소총,저격총,권총,저격총,저격총,권총,저격총,소총,산탄총,산탄총,저격총,소총,권총,권총,산탄총,권총,"
 +"에너지건,".repeat(20)+"신화총,".repeat(20)).split(",");
const ITEMS=Array.from({length:100},(_,i)=>{const g=Object.keys(G)[i/20|0];return{g,no:i+1,id:"No."+(i+1),name:ADJ[i/20|0][i%20]+" "+TYPE[i],type:TYPE[i],dmg:G[g][2]+i%20,img:"cut/"+String(i+1).padStart(3,"0")+".png"}});
[["새벽의 리볼버","리볼버"],["여명의 권총","권총"],["천궁의 권총","권총"],["은하수 리볼버","리볼버"],
 ["천사의 기관단총","기관단총"],["깃털 기관단총","기관단총"],["후광 기관단총","기관단총"],
 ["성좌 돌격소총","돌격소총"],["월광 소총","소총"],["백야 소총","소총"],["창공 소총","소총"],
 ["구름 산탄총","산탄총"],["천둥구름 산탄총","산탄총"],["북극성 저격총","저격총"],["직녀성 저격총","저격총"],
 ["대천사","신화총"],["세라핌","신화총"],["케루빔","신화총"],["발키리","신화총"],["천상의 심판","신화총"]
].forEach(([name,type],i)=>ITEMS.push({g:"천상",no:101+i,id:"No."+(101+i),name,type,dmg:G["천상"][2]+i,img:"cut/"+(101+i)+".png"}));

const PRICE={"일반":200,"고급":500,"희귀":1200,"영웅":3000,"전설":8000,"천상":20000};
let s={};
try{s=JSON.parse(localStorage.getItem("gacha100"))||{}}catch(e){}
function fresh(o){return Object.assign({own:{},n:0,coin:1000,fuel:10,t:Date.now(),eq:"No.1",up:{},market:[],nick:"",diff:"easy",sens:1,auto:true,bgm:true,map:"random",agent:"gale",xp:0,stats:{games:0,wins:0,kills:0,heads:0},daily:{},attend:"",miles:{}},o)}
s=fresh(s);s.own["No.1"]=s.own["No.1"]||1;
const $=id=>document.getElementById(id);
const UPCOST={"일반":100,"고급":200,"희귀":400,"영웅":800,"전설":1500,"천상":3000};
const RATE=[100,100,90,80,70,60,50,40,30,20];
const gun=()=>ITEMS.find(i=>i.id===s.eq)||ITEMS[0];
function save(){try{localStorage.setItem("gacha100",JSON.stringify(s))}catch(e){}}
const today=()=>new Date().toLocaleDateString("sv");
function daily(){if(s.daily.date!==today())s.daily={date:today(),kills:0,heads:0,wins:0,draws:0,got:{}};return s.daily}
function tick(){
 const now=Date.now();
 if(s.fuel>=10)s.t=now;
 else{const k=Math.floor((now-s.t)/60000);if(k>0){s.fuel=Math.min(10,s.fuel+k);s.t+=k*60000;save()}}
 $("coin").textContent=s.coin;if($("fuel"))$("fuel").textContent=s.fuel+"/10";
}
function card(it,sub,locked){
 const d=document.createElement("div");d.className="card"+(locked?" locked":"");d.style.setProperty("--c",G[it.g][0]);
 d.innerHTML=`<img src="${it.img}" alt="" loading="lazy"><b>${it.g}</b>${it.name}<br><small>${sub}</small>`;
 d.onclick=()=>detail(it);return d;
}
function popup(html,color="#f5b301"){
 const d=$("detail");d.style.setProperty("--c",color);d.innerHTML=html+"<br><button>확인</button>";
 d.querySelector("button:last-child").onclick=()=>$("modal").hidden=true;$("modal").hidden=false;
}
function detail(it){
 const n=s.own[it.id]||0,d=$("detail");d.style.setProperty("--c",G[it.g][0]);
 d.innerHTML=`<img src="${it.img}" alt="" class="${n?"":"locked"}"><h2>${it.name}${s.up[it.id]?` <span style="color:#17e5b4">+${s.up[it.id]}</span>`:""}</h2><p style="color:${G[it.g][0]}">${it.g} · ${it.id}</p><p>${it.type} · ${FPS.KIND[it.type][3]}<br>몸통 ${FPS.bodyDmg(it)} · 머리 ${FPS.bodyDmg(it)*3}<br>탄창 ${FPS.KIND[it.type][0]} · 초당 ${(1/FPS.KIND[it.type][1]).toFixed(1)}발<br>보유 ${n}개</p>`;
 if(n){
  const e=document.createElement("button");e.textContent=s.eq===it.id?"장착 중":"장착";e.disabled=s.eq===it.id;
  e.onclick=()=>{s.eq=it.id;save();render();$("modal").hidden=true};d.append(e);
 }
 const lv=s.up[it.id]||0;
 if(n&&lv<10){
  const cost=UPCOST[it.g]*(lv+1),e=document.createElement("button");e.textContent=`⚒ 강화 ${RATE[lv]}% (🪙${cost})`;e.disabled=s.coin<cost;
  e.onclick=()=>{if(s.coin<cost)return;s.coin-=cost;const ok=Math.random()*100<RATE[lv];if(ok)s.up[it.id]=lv+1;save();render();detail(it);
   const m=document.createElement("p");m.textContent=ok?`✨ 강화 성공! +${lv+1}`:"💥 강화 실패 (단계는 유지)";m.style.color=ok?"#17e5b4":"#ff4655";$("detail").prepend(m)};d.append(e);
 }
 if(n>1){
  const v=G[it.g][2],e=document.createElement("button");e.className="sub";e.textContent=`중복 1개 판매 (+🪙${v})`;
  e.onclick=()=>{s.own[it.id]--;s.coin+=v;save();render();detail(it)};d.append(e);
 }
 const c=document.createElement("button");c.className="sub";c.textContent="닫기";c.onclick=()=>$("modal").hidden=true;d.append(c);
 $("modal").hidden=false;
}
function pick(min){
 const gs=Object.keys(G).slice(min);
 let r=Math.random()*gs.reduce((a,g)=>a+G[g][1],0),g=gs[0];
 for(g of gs){if((r-=G[g][1])<0)break}
 const l=ITEMS.filter(i=>i.g===g);return l[Math.floor(Math.random()*l.length)];
}
