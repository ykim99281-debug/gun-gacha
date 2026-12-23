// 3D 렌더러 (Three.js r128). 지도 1칸 = 1, 눈높이 0.5
const R3=(()=>{
let ren,scene,cam,vscene,vcam,gun,gunKey,botMeshes=[],nadeMeshes=[],botRef,smokeMeshes=[],coreMesh,strikeMesh,fx=[],flashLight;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const mat=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o});
const glow=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
function box(p,w,h,d,m,x,y,z){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);p.add(b);return b}
function cyl(p,r,h,m,x,y,z){const b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),m);b.position.set(x,y,z);p.add(b);return b}
function tex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"));return new THREE.CanvasTexture(c)}
function wallTex(base,line){return tex(128,128,g=>{
 g.fillStyle=base;g.fillRect(0,0,128,128);
 for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?"#ffffff0a":"#0000001a";g.fillRect(Math.random()*128,Math.random()*128,3,3)}
 g.strokeStyle="#0006";g.lineWidth=3;g.strokeRect(1,1,126,126);g.strokeRect(10,44,108,70);
 g.fillStyle=line;g.fillRect(0,14,128,4);g.fillStyle="#0004";g.fillRect(0,116,128,12);
 for(const [x,y] of [[16,50],[112,50],[16,108],[112,108]]){g.fillStyle="#0008";g.fillRect(x-2,y-2,4,4)}
})}
function label(text,color){
 const t=tex(256,64,g=>{g.font="bold 36px system-ui";g.textAlign="center";g.lineWidth=6;g.strokeStyle="#000a";g.strokeText(text,128,44);g.fillStyle=color;g.fillText(text,128,44)});
 return new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:true}));
}
function init(canvas,M){
 ren=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
 ren.setSize(960,540,false);ren.autoClear=false;
 scene=new THREE.Scene();scene.background=new THREE.Color(M.sky);scene.fog=new THREE.Fog(M.sky,6,24);
 cam=new THREE.PerspectiveCamera(60,16/9,.05,60);
 scene.add(new THREE.HemisphereLight(0xdfe8ff,0x3a2c22,.85));
 const sun=new THREE.DirectionalLight(0xfff0d8,.65);sun.position.set(4,8,2);scene.add(sun);
 flashLight=new THREE.PointLight(0xffc060,0,5);scene.add(flashLight);
 const ft=tex(128,128,g=>{g.fillStyle=M.floor;g.fillRect(0,0,128,128);for(let i=0;i<700;i++){g.fillStyle=Math.random()<.5?"#ffffff0c":"#00000022";g.fillRect(Math.random()*128,Math.random()*128,2,2)}g.strokeStyle="#0005";g.lineWidth=2;g.strokeRect(0,0,128,128)});
 ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.repeat.set(24,16);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(24,16),mat(0xffffff,{map:ft}));floor.rotation.x=-Math.PI/2;floor.position.set(12,0,8);scene.add(floor);
 const geo=new THREE.BoxGeometry(1,1,1),a=mat(0xffffff,{map:wallTex(M.wall,"#50e6dc")}),b=mat(0xffffff,{map:wallTex(M.siteWall,"#ffbe3c")}),top=mat(0x222833),S=M.site;
 const inner=(x,y)=>x>0&&x<23&&y>0&&y<15;
 M.map.forEach((row,y)=>[...row].forEach((ch,x)=>{
  if(ch!=="#")return;
  const near=x>=S.x-1&&y<=S.y+S.h,m=near?b:a,w=new THREE.Mesh(geo,[m,m,top,top,m,m]);w.position.set(x+.5,.5,y+.5);scene.add(w);
  if(inner(x,y)&&(x*7+y*3)%5===0){box(scene,.55,.35,.55,mat(0x6b5130),x+.5,1.18,y+.5)}
  if(!inner(x,y)){const h=1+((x*13+y*7)%4)*.7;box(scene,1,h,1,mat(M.tower),x+.5,1+h/2,y+.5);if((x+y)%3===0)box(scene,1.02,.06,1.02,glow(0x50e6dc),x+.5,1+h*.7,y+.5)}
 }));
 const mark=tex(256,256,g=>{g.strokeStyle="#ffbe3c";g.lineWidth=12;g.setLineDash([30,14]);g.strokeRect(8,8,240,240);g.fillStyle="#ffbe3ccc";g.font="bold 150px system-ui";g.textAlign="center";g.fillText("A",128,182)});
 const site=new THREE.Mesh(new THREE.PlaneGeometry(S.w,S.h),glow(0xffffff,{map:mark,transparent:true,opacity:.55,depthWrite:false}));
 site.rotation.x=-Math.PI/2;site.position.set(S.x+S.w/2,.01,S.y+S.h/2);scene.add(site);
 for(let i=0;i<60;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.05,4,4),glow(0xffffff,{fog:false}));const q=i*2.4;s.position.set(12+Math.cos(q)*26,6+(i*17%13),8+Math.sin(q)*26);scene.add(s)}
 vscene=new THREE.Scene();vcam=new THREE.PerspectiveCamera(50,16/9,.01,10);
 vscene.add(new THREE.HemisphereLight(0xffffff,0x444455,.95));const l=new THREE.DirectionalLight(0xffffff,.7);l.position.set(-1,2,1);vscene.add(l);
 botMeshes=[];nadeMeshes=[];botRef=null;smokeMeshes=[];fx=[];gun=null;gunKey=null;
 coreMesh=new THREE.Group();cyl(coreMesh,.12,.22,mat(0x333a48),0,.11,0);coreMesh.userData.orb=new THREE.Mesh(new THREE.OctahedronGeometry(.1),glow(0xffd23f));coreMesh.userData.orb.position.y=.34;coreMesh.add(coreMesh.userData.orb);
 cyl(coreMesh,.015,6,glow(0xff5a3c,{transparent:true,opacity:.5}),0,3,0);scene.add(coreMesh);
 strikeMesh=cyl(scene,2.6,8,glow(0xff4655,{transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}),0,4,0);
}
// 높이 0.8 인간형. 머리는 0.56 위
function makeBot(name,ally){
 const g=new THREE.Group(),u={parts:[]},P=(m)=>{u.parts.push(m);return m};
 const red=mat(ally?0x1fa896:0xc3364a),dark=mat(0x222733),skin=mat(0xe8b48c),armor=mat(ally?0x11564f:0x6e1c2c);
 u.legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(0,.27,s*.055);P(box(l,.08,.27,.08,dark,0,-.135,0));box(l,.11,.04,.085,mat(0x111111),.015,-.25,0);g.add(l);return l});
 P(box(g,.12,.29,.23,red,0,.415,0));P(box(g,.145,.17,.2,armor,.005,.44,0));box(g,.01,.03,.06,glow(0xffb347),.08,.48,.04);
 for(const s of [-1,1]){const a=P(box(g,.07,.24,.065,armor,.04,.42,s*.15));a.rotation.z=.5}
 box(g,.26,.05,.04,mat(0x0d0f14),.17,.4,.07);
 const head=P(new THREE.Mesh(new THREE.SphereGeometry(.085,14,12),skin));head.position.set(0,.66,0);g.add(head);
 const helm=P(new THREE.Mesh(new THREE.SphereGeometry(.097,14,8,0,Math.PI*2,0,Math.PI/2),mat(0x3a4050)));helm.position.set(0,.67,0);g.add(helm);
 box(g,.02,.028,.12,glow(ally?0x7fffe6:0xff5a3c),.085,.665,0);
 u.flash=new THREE.Mesh(new THREE.OctahedronGeometry(.05),glow(0xffd23f));u.flash.position.set(.33,.4,.07);g.add(u.flash);
 u.name=label(name,ally?"#7fffe6":"#ff8a95");u.name.scale.set(.5,.125,1);u.name.position.y=.95;g.add(u.name);
 u.hp=new THREE.Sprite(new THREE.SpriteMaterial({color:ally?0x17e5b4:0xff4655}));u.hp.position.y=.86;g.add(u.hp);
 u.mats=[...new Set(u.parts.map(m=>m.material))];u.dead=0;u.walk=0;g.userData=u;scene.add(g);return g;
}
// 총 종류별 1인칭 모델. 앞쪽이 -z
function makeGun(type,color){
 const g=new THREE.Group(),body=mat(0x2b303c),metal=mat(0x8b93a5),accent=mat(color,{emissive:color,emissiveIntensity:.25}),wood=mat(0x7a5232),lit=glow(color);
 const B=(w,h,d,m,y,z,x=0)=>box(g,w,h,d,m,x,y,z),C=(r,l,m,y,z)=>{const c=cyl(g,r,l,m,0,y,z);c.rotation.x=Math.PI/2;return c};
 let tip=-.3;
 const grip=()=>{const h=B(.04,.11,.055,body,-.085,.07);h.rotation.x=.3};
 if(type==="권총"){B(.05,.055,.24,metal,0,-.05);B(.045,.035,.2,body,-.042,-.03);B(.052,.012,.2,accent,.012,-.05);grip();tip=-.18}
 else if(type==="리볼버"){C(.018,.24,metal,.012,-.11);C(.042,.075,body,-.012,.025);B(.038,.045,.12,metal,-.01,.01);B(.012,.012,.22,accent,.035,-.11);const h=B(.042,.11,.06,wood,-.075,.09);h.rotation.x=.45;tip=-.24}
 else{
  grip();
  const long=type==="저격총"||type==="산탄총";
  B(.06,.075,.28,body,0,-.02);B(.063,.014,.26,accent,.022,-.02);
  B(.05,.06,.16,type==="산탄총"?wood:body,-.015,.19);
  C(.016,long?.36:.2,metal,.01,long?-.34:-.26);tip=long?-.53:-.37;
  if(type==="산탄총"){C(.014,.3,body,-.026,-.3);B(.05,.045,.11,wood,-.026,-.27)}
  else if(type==="저격총"){C(.028,.18,body,.075,-.01);B(.012,.03,.02,metal,.048,-.01);C(.03,.012,lit,.075,-.102)}
  else{const m=B(.036,type==="기관단총"?.15:.11,.055,metal,type==="기관단총"?-.11:-.09,-.07);m.rotation.x=-.2;B(.02,.022,.1,metal,.055,0)}
  if(type==="에너지건"||type==="신화총"){for(let i=0;i<3;i++)C(.03,.018,lit,.01,-.19-i*.055);B(.064,.022,.1,lit,-.012,0)}
  if(type==="신화총")for(const s of [-1,1]){const w=B(.012,.05,.22,accent,.03,-.1,s*.055);w.rotation.y=s*.25}
 }
 const hand=mat(0x3b4252);box(g,.06,.06,.09,hand,.0,-.11,.09);const arm=box(g,.07,.07,.3,hand,.04,-.16,.25);arm.rotation.set(.3,.2,0);
 const f=new THREE.Mesh(new THREE.OctahedronGeometry(.045),glow(0xffe08a));f.position.set(0,.01,tip);f.scale.set(1,1,1.8);g.add(f);g.userData.flash=f;return g;
}
function spark(x,y,z,color,n=8){for(let i=0;i<n;i++){const m=box(scene,.025,.025,.025,glow(color),x,y,z);fx.push({m,v:V(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(1.6),t:.35,grav:4})}}
function tracer(from,to,color=0xffe08a){
 const g=new THREE.BufferGeometry().setFromPoints([V(...from),V(...to)]);
 const m=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.8}));scene.add(m);fx.push({m,t:.07});
}
function render(S){
 const {P,bots,roster,nades,smokes,core,strike,dt,fov,hor,ads,flash,kind,color,move,reload,scope}=S;
 cam.fov=2*Math.atan(Math.tan(fov/2)*9/16)*180/Math.PI;cam.setViewOffset(640,360,0,-hor,640,360);
 cam.position.set(P.x,.5,P.y);cam.lookAt(P.x+Math.cos(P.a),.5,P.y+Math.sin(P.a));
 if(botRef!==roster){botMeshes.forEach(m=>scene.remove(m));botMeshes=bots.map(b=>makeBot(b.name,b.ally));botRef=roster}
 while(nadeMeshes.length<nades.length){const n=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),glow(0xffb347));scene.add(n);nadeMeshes.push(n)}
 nadeMeshes.forEach((m,i)=>{const n=nades[i];m.visible=!!n;if(n)m.position.set(n.x,.09+Math.abs(Math.sin(n.t*9))*n.t*.5,n.y)});
 bots.forEach((b,i)=>{
  const m=botMeshes[i],u=m.userData;
  if(b.hp<=0){u.dead+=dt;m.rotation.z=Math.min(1,u.dead*3)*1.45;m.visible=u.dead<1.6;u.hp.visible=u.name.visible=u.flash.visible=false;return}
  const moved=Math.hypot(b.x-m.position.x,b.y-m.position.z);u.walk+=moved*14;
  m.position.set(b.x,0,b.y);const to=b.face||P;m.rotation.y=-Math.atan2(to.y-b.y,to.x-b.x);
  u.legs.forEach((l,j)=>l.rotation.z=moved>.001?Math.sin(u.walk+j*Math.PI)*.6:0);
  u.mats.forEach(x=>x.emissive.setHex(b.hit>0?0x884444:0));
  u.flash.visible=b.flash>0;u.hp.scale.set(.32*Math.max(0,b.hp)/(b.max||100),.025,1);
 });
 while(smokeMeshes.length<smokes.length){const s=new THREE.Group();for(let i=0;i<7;i++){const q=new THREE.Mesh(new THREE.SphereGeometry(i?.65:1,16,12),mat(0xaebdd2,{transparent:true,opacity:i?.55:.85,depthWrite:false,side:THREE.DoubleSide}));if(i)q.position.set(Math.cos(i*1.05)*.55,(i%3)*.25,Math.sin(i*1.05)*.55);s.add(q)}scene.add(s);smokeMeshes.push(s)}
 smokeMeshes.forEach((s,i)=>{const o=smokes[i];s.visible=!!o;if(o){s.position.set(o.x,.45,o.y);s.rotation.y+=dt*.5}});
 coreMesh.visible=!!core;if(core){coreMesh.position.set(core.x,0,core.y);coreMesh.userData.orb.rotation.y+=dt*4}
 strikeMesh.visible=!!strike;if(strike){strikeMesh.position.set(strike.x,4,strike.y);strikeMesh.material.opacity=.2+.2*Math.sin(performance.now()/60)}
 flashLight.intensity=flash>0?1.6:0;flashLight.position.set(P.x+Math.cos(P.a)*.4,.5,P.y+Math.sin(P.a)*.4);
 fx=fx.filter(f=>{if((f.t-=dt)<=0){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();return false}if(f.v){f.v.y-=f.grav*dt;f.m.position.addScaledVector(f.v,dt)}return true});
 if(gunKey!==kind+color){if(gun)vscene.remove(gun);gun=makeGun(kind,color);vscene.add(gun);gunKey=kind+color}
 const t=performance.now()/1000,sway=Math.sin(t*9)*.008*move+Math.sin(t*1.6)*.002,kick=flash>0?.035:0,r=reload>0?1:0;
 const tx=ads?0:.17,ty=ads?-.105:-.16;
 gun.position.x+=(tx+sway-gun.position.x)*Math.min(1,dt*14);gun.position.y=ty+Math.abs(sway)-r*.12;gun.position.z=-.46+kick;
 gun.rotation.set(kick*3-r*.6,ads?0:.07,r*.7);gun.userData.flash.visible=flash>0;gun.visible=!scope;
 ren.clear();ren.render(scene,cam);ren.clearDepth();ren.render(vscene,vcam);
}
function dispose(){if(ren){ren.dispose();ren.forceContextLoss();ren=null}}
return{init,render,dispose,spark,tracer};
})();
