import solver from 'javascript-lp-solver'
// Vertical reactions at vertices of each contact patch balance weight and moments.
function stable(){
 const constraints={},variables={}

 for(let [i,t] of pieces.entries()){
  constraints['w'+i]={equal:1};constraints['x'+i]={equal:t.x};constraints['z'+i]={equal:t.z}
  let bottom=t.y-dim[t.p][1]/2
  let [u,v]=axes(t.a)
  for(let [j,b] of (bottom===0?[[null,null]]:pieces.entries())){
   if(b&&Math.abs(b.y+dim[b.p][1]/2-bottom)>.001)continue
   let poly=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,c])=>[0,1].map(k=>(k?t.z:t.x)+(a*u[k]*dim[t.p][0]+c*v[k]*dim[t.p][2])/2))
   if(b)for(let [k,[x,z]] of axes(b.a).entries())for(let sign of [1,-1]){
    let dist=([X,Z])=>sign*((X-b.x)*x+(Z-b.z)*z)-dim[b.p][k*2]/2
    poly=poly.flatMap((a,n)=>{let c=poly[(n+1)%poly.length],d=dist(a),e=dist(c),out=d<=0?[a]:[];if((d<=0)!=(e<=0))out.push(a.map((v,h)=>v+(c[h]-v)*d/(d-e)));return out})
   }
   poly.forEach(([x,z],n)=>{let f={cost:1};for(let [id,s] of [[i,1],[j,-1]])if(id!==null){f['w'+id]=s;f['x'+id]=s*x;f['z'+id]=s*z}variables[i+'_'+j+'_'+n]=f})
  }
 }
 return solver.Solve({optimize:'cost',opType:'min',constraints,variables}).feasible
}
﻿import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import R from '@dimforge/rapier3d-compat'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene,camera=new T.OrthographicCamera(-35,35,35,-35,.1,1000),ctrl=new OrbitControls(camera,canvas)
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setClearColor(0xd6eae3);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xffefd8,2.2);sun.position.set(45,100,32);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,far:240});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035
scene.add(sun,new T.HemisphereLight(0xffffff,0xe1ece5,2))
const floor=new T.Mesh(new T.CylinderGeometry(44,45,2,100),new T.MeshStandardMaterial({color:0xfff6dc}));floor.position.y=-1;floor.receiveShadow=true;scene.add(floor)
let grid=new T.GridHelper(60,40,0x85a697,0xd3d9c9);grid.position.y=.01;scene.add(grid)
ctrl.maxPolarAngle=1.52;ctrl.enablePan=false;ctrl.minZoom=.4;ctrl.maxZoom=5
const D=Math.PI/180,dim=[[15,1,3],[15,3,1],[3,15,1]],plans=[]
function plan(name,text,fn,n=10){let arr=[];for(let i=0;i<n;i++)fn((x,z,a=0,p=0)=>arr.push({x,z,a,p,i}),i);plans.push({name,text,arr})}
plan('나선형 탑','한 층마다 15°씩 돌려요. 중심이 한 줄에 놓이나요?',(add,i)=>add(0,0,15*i),20)
for(let p of [0,1])plan(p?'사각형 세우기':'사각형 눕히기','두 개씩 평행하게 놓고 다음 층은 직각으로 돌려요. 같은 개수로 높이를 비교해요.',(add,i)=>{for(let t of [-6,6])i%2?add(t,0,90,p):add(0,t,0,p)})
function ring(n,r,p){return (add,i)=>{for(let j=0;j<n;j++){let a=(j+i%2*.5)*360/n;add(Math.sin(a*D)*r,Math.cos(a*D)*r,a,p)}}}
plan('삼각형 10층','세 변을 놓고 다음 층은 60° 돌려 교차해요.',ring(3,5.1,1))
plan('모둠 원형 탑','한 사람씩 돌아가며 이음매 위에 조각을 걸쳐요.',ring(8,19,1),6)
plan('십자 탑','중심을 지키며 한 조각씩 교차해요.',(add,i)=>add(0,0,i*90,1))
plan('시소 저울','양쪽에 같은 무게를 놓아요. 중심에서 더 멀리 놓으면 어떻게 될까요?',add=>{add(0,0,90);add(0,0);add(-2,0,90);add(2,0,90)},1)
plan('돌출 다리','양쪽에서 조금씩 내밀어요. 맨 위를 더 밀면 어떻게 될까요?',(add,i)=>{for(let s of [-1,1])add(s*(14-[0,1,2.5,6][i]),0)},4)
plan('자유 건축','다리, 궁전, 동물도 만들 수 있어요. 쌓기 전에 어디가 기울지 예상해 보세요.',()=>{})
plan('심화 · 쌍탑 하늘다리','두 교각을 번갈아 쌓고, 양끝에서 2칸씩 내민 다음 가운데를 이으세요.',(add,i)=>{
 if(i<6)for(let s of [-1,1])for(let j of [-5,5])i%2?add(15*s+j,0,90,1):add(15*s,j,0,1)
 else for(let z of [-5,5])if(i<9)for(let s of [-1,1])add((15-(i-6)*2)*s,z);else add(0,z)
},10)
plan('심화 · 이중 나선','평행한 두 조각을 한 쌍으로 놓아요. 중심을 기준으로 15°씩 함께 돌리세요.',(add,i)=>{for(let s of [-1,1])add(s*2*Math.sin(i*15*D),s*2*Math.cos(i*15*D),15*i)},22)
plan('심화 · 다층 목탑','네 층마다 넓은 처마를 만들어요. 위로 갈수록 받침 간격을 좁혀 보세요.',(add,i)=>{let r=6-Math.floor(i/4);if(i%4===3){for(let x of [-6,-3,0,3,6])add(x,0,90)}else for(let s of [-r,r])i%2?add(s,0,90,1):add(0,s,0,1)},15)
plan('심화 · 육각 등대','아래층의 이음매를 가로질러 다음 층을 30° 돌려 올려요.',ring(6,14.2,1),10)
plan('심화 · 부채 계단','층마다 회전하는 방향을 바꿔 부채를 펼쳐요. 좌우 끝이 얼마나 튀어나왔나요?',(add,i)=>add(0,0,15*Math.abs(i%12-6)),26)
plan('심화 · 공중 전망대','기둥 위에 가로 받침을 놓고 가운데부터 발판을 넓혀요.',(add,i)=>{if(i<8)for(let s of [-4,4])i%2?add(s,0,90,1):add(0,s,0,1);else if(i===8)for(let z of [-4,4])add(0,z);else if(i===9)for(let x of [0,-3,3,-6,6])add(x,0,90);else for(let s of [-6,6])i%2?add(s,0,90,1):add(0,s,0,1)},12)
plans.unshift(...plans.splice(-6))

const basics=[
 ['처음 놓기','넓은 면이 바닥에 닿으면 잘 넘어지지 않아요.',[[0,0,0,0,'빛나는 ‘눕혀’를 주황 자리에 끌어 놓고 ✓를 눌러요.'],[0,0,0,0,'같은 조각을 첫 조각 위에 포개 보세요. 두 끝이 맞아야 해요.']]],
 ['십자 쌓기','교차하는 부분의 가운데에 무게가 실리면 안정적이에요.',[[0,0,0,0,'첫 조각을 가운데에 눕혀요.'],[0,0,90,0,'두 번째 조각을 올리고 노란 손잡이를 ¼바퀴 돌려 십자를 만들어요.'],[0,0,0,0,'다시 돌려 첫 조각과 같은 방향으로 쌓아요.']]],
 ['두 발 다리','윗조각의 양 끝을 받치면 가운데가 비어도 버텨요.',[[-5,0,0,2,'‘세워’를 끌어 왼쪽 기둥을 세워요.'],[5,0,0,2,'오른쪽에 같은 높이의 기둥을 세워요.'],[0,0,0,0,'‘눕혀’를 두 기둥 위 주황 자리에 올려요. 양끝을 살펴보세요.']]],
 ['사각 탑','아래 두 조각에 걸쳐야 위층이 기울지 않아요.',Array.from({length:8},(_,i)=>{let t=i%2?5:-5;return i%4<2?[0,t,0,1,i%2?'같은 방향으로 나란히 세워요.':'옆으로 세운 긴 조각을 받침으로 놓아요.']:[t,0,90,1,i%2?'다른 쪽도 같은 방향으로 연결해요.':'손잡이를 돌려 두 받침에 걸쳐요.']})],
 ['돌출 균형','위로 갈수록 조금씩 내밀어요. 아래쪽에는 위 조각들의 무게가 함께 실려요.',[[-5,0,0,0,'첫 조각을 왼쪽에 눕혀요.'],[-3,0,0,0,'오른쪽으로 조금 내밀어요.'],[0,0,0,0,'아래 조각과 절반 이상 겹치게 놓아요.'],[5,0,0,0,'마지막 조각을 내밀어요. 중심 보기를 눌러 무게가 어디에 모였는지 확인하세요.']]]
]
plans.unshift(...basics.map(([name,text,a],i)=>({name:'기초 '+(i+1)+' · '+name,text,lesson:true,arr:a.map(([x,z,a,p,help],j)=>({x,z,a,p,help,i:i===2?+(j===2):i===3?Math.floor(j/2):j}))})))
function near(t,o){return Math.hypot(t.x-o.x,t.z-o.z)<1.9}
function aligned(t,o){return Math.abs(Math.sin((t.a-o.a)*D))<.16}
function guide(){
 let lesson=q.lesson,t=q.arr[matched],done=!t
 document.body.classList.toggle('guided',!!lesson)
 $('coach').hidden=!lesson
 document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('pick',!!lesson&&+b.dataset.p===t?.p))
 if(!lesson)return
 target(done?q.arr.length:matched+1)
 outline.visible=!done&&!world
 $('lesson').textContent=done?'★ '+q.name+' 성공!':q.name+'　'+(matched+1)+' / '+q.arr.length
 $('instruction').textContent=done?q.text:t.help
 $('advance').hidden=!done
 $('advance').textContent=q===plans[basics.length-1]?'심화 작품에 도전 →':'다음 연습 →'
 $('step').textContent=done?'연습 완료':matched+'개 성공 · '+(q.arr.length-matched)+'개 남았어요'
}
$('advance').onclick=()=>{$('plan').selectedIndex++;reset()}

plans.forEach((q,i)=>$('plan').add(new Option((i+1)+'　'+q.name,i)))
const mats=Array.from({length:5},(_,k)=>{let c=document.createElement('canvas');c.width=512;c.height=96;let g=c.getContext('2d');g.fillStyle=['#efbc7b','#ecc18b','#ffc984','#eab477','#f9d39b'][k];g.fillRect(0,0,512,96);for(let j=0;j<120;j++){g.strokeStyle='rgba(134,66,8,'+Math.random()*.16+')';let y=Math.random()*96;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(130,y+7,310,y-6,512,y+3);g.stroke()}let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map})})
const geo=dim.map(d=>new RoundedBoxGeometry(...d,2,.08)),ghost=new T.Mesh(geo[0],new T.MeshBasicMaterial({color:0x00ae89,transparent:true,opacity:.55})),dot=new T.Mesh(new T.SphereGeometry(.65),new T.MeshBasicMaterial({color:0xf03738,depthTest:false,transparent:true})),line=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xe22a29,dashSize:.6,gapSize:.3,depthTest:false,transparent:true}))
dot.renderOrder=5;line.renderOrder=4;scene.add(ghost,dot,line)
let pieces=[],q,cur,show=false,preview=false,world,ready=false,elapsed=0,span=55,custom=false
R.init().then(()=>{ready=true;refresh()})
function resize(){let w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);let v=span/2*Math.max(1,h/w);Object.assign(camera,{left:-v*w/h,right:v*w/h,top:v,bottom:-v});camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas.parentElement)
function look(x,y,z){camera.position.copy(ctrl.target).add(new T.Vector3(x,y,z));ctrl.update()}
look(65,62,94)
function axes(a){return [[Math.cos(a*D),-Math.sin(a*D)],[Math.sin(a*D),Math.cos(a*D)]]}
function overlap(a,b){let A=axes(a.a),B=axes(b.a);return [...A,...B].every(([x,z])=>{let ext=(m,p)=>(Math.abs(x*m[0][0]+z*m[0][1])*dim[p][0]+Math.abs(x*m[1][0]+z*m[1][1])*dim[p][2])/2;return Math.abs((a.x-b.x)*x+(a.z-b.z)*z)<ext(A,a.p)+ext(B,b.p)-.001})}
function height(o){return Math.max(0,...pieces.filter(t=>overlap(o,t)).map(t=>t.y+dim[t.p][1]/2))+dim[o.p][1]/2}
function set(m,o){m.position.set(o.x,o.y,o.z);m.rotation.set(0,o.a*D,0)}
function center(){let v=new T.Vector3;for(let t of pieces)v.add(t.m.position);v.divideScalar(pieces.length||1);dot.position.copy(v);line.geometry.setFromPoints([v,new T.Vector3(v.x,0,v.z)]);line.computeLineDistances();line.visible=dot.visible=show&&pieces.length>0}
const ref=$('model'),rr=new T.WebGLRenderer({canvas:ref,antialias:true}),rs=new T.Scene,rc=new T.OrthographicCamera(-28,28,22,-22,.1,500),orbit=new OrbitControls(rc,ref)
rr.setClearColor(0x1b3937);rr.setPixelRatio(1.5);orbit.enablePan=false
let lamp=sun.clone();lamp.castShadow=false;rs.add(lamp,new T.HemisphereLight(0xffffff,0xffedde,1.8))
let active=false;let models=[],idx=0,assist=false,fall=null,bad=false,focus=false,matched=0
const orange=new T.MeshStandardMaterial({color:0xff7828}),outline=new T.Mesh(geo[0],new T.MeshBasicMaterial({wireframe:true,color:0xff741c,transparent:true,opacity:.35}))
scene.add(outline)
function target(j){
 idx=Math.min(q.arr.length,Math.max(1,j))
 models.forEach((m,i)=>{m.visible=i<idx;m.material=i===idx-1?orange:mats[i%5]})
 $('which').textContent=q.arr.length?idx+' / '+q.arr.length:'자유'
 $('slider').value=idx
 let t=q.arr[idx-1]
 $('target').textContent=t?'주황 조각 · '+(t.i+1)+'층 · '+['눕히기','옆으로','세우기'][t.p]:'나만의 구조를 만들어 보세요.'
 outline.visible=assist&&!!t&&!world
 if(t){outline.geometry=geo[t.p];set(outline,t)}
}
function model(){
 models.forEach(m=>rs.remove(m));models=[]
 for(let t of q.arr){t.y=Math.max(0,...q.arr.slice(0,models.length).filter(o=>overlap(t,o)).map(o=>o.y+dim[o.p][1]/2))+dim[t.p][1]/2;let m=new T.Mesh(geo[t.p],mats[0]);set(m,t);rs.add(m);models.push(m)}
 let h=Math.max(0,...q.arr.map(o=>o.y+dim[o.p][1]/2))
 orbit.target.set(0,h/2,0);rc.position.set(56,48+h/2,78);rc.zoom=1;orbit.update()
 let v=Math.max(18,h*.55+11,q.name.includes('원형')?32:0)
 rr.setSize(ref.clientWidth,ref.clientHeight,false);let w=v*ref.clientWidth/ref.clientHeight;Object.assign(rc,{left:-w,right:w,top:v,bottom:-v});rc.updateProjectionMatrix()
 $('slider').max=q.arr.length||1;target(q.arr.length)
}
function refresh(){
 let n=pieces.length,h=Math.max(0,...pieces.map(o=>o.y+dim[o.p][1]/2))
 cur.y=height(cur)
 if(active&&q.lesson&&q.arr[matched]){
  const t=q.arr[matched];cur.y=t.y
  const ok=near(t,cur)&&aligned(t,cur)&&t.p===cur.p
  ghost.material.color.setHex(ok?0x00ae69:0x209dda)
  $('msg').textContent=cur.p!==t.p?'아래 빛나는 나무를 골라요.':ok?'잘 맞았어요! ✓를 눌러요.':near(t,cur)?'노란 손잡이를 돌려요.':'주황 자리로 끌어 보세요.'
 }else ghost.material.color.setHex(0x00ae89)
 ghost.geometry=geo[cur.p];set(ghost,cur);ghost.visible=active&&!world&&!fall
 $('stats').textContent=n+'조각　'+(h*.78).toFixed(1)+' cm'
 $('bar').max=q.arr.length||1;$('bar').value=matched
 $('step').textContent=q.arr.length?(matched===q.arr.length?'도안 완성!':'도안 일치 '+matched+' / '+q.arr.length):'자유 건축'
 dialPosition()
 span=Math.max(60,h+32);camera.position.y+=h*.43-ctrl.target.y;ctrl.target.y=h*.43;ctrl.update();resize();center()
 $('place').disabled=!!world||!!fall||!ready
}
function cancel(){
 hide();if(world)world.free();world=null;fall=null;bad=false;pieces.forEach(o=>set(o.m,o));$('msg').textContent=''
}
function reset(){
 cancel();while(pieces.length)scene.remove(pieces.pop().m)
 q=plans[$('plan').selectedIndex];cur={x:0,z:0,p:0,a:0};matched=0;camera.zoom=1;$('tip').textContent=q.text;assist=!!q.lesson;outline.material.wireframe=!q.lesson;outline.material.opacity=q.lesson?.65:.35;model();refresh();guide();if(q.lesson){look(45,85,92);camera.zoom=1.35;camera.updateProjectionMatrix()}else $('hint').textContent="윤곽 힌트"
}
function score(){
 let used=new Set()
 for(let o of pieces){let i=q.arr.findIndex((t,j)=>!used.has(j)&&t.p===o.p&&Math.abs(Math.sin((t.a-o.a)*D))<.055&&Math.abs(t.y-o.y)<.1&&Math.hypot(t.x-o.x,t.z-o.z)<.76);if(i>=0)used.add(i)}
 matched=used.size
 if(assist)target(q.arr.findIndex((_,i)=>!used.has(i))+1||q.arr.length)
}
$('plan').onchange=$('reset').onclick=reset
$('slider').oninput=e=>target(+e.target.value)
$('prev').onclick=()=>target(idx-1);$('next').onclick=()=>target(idx+1)
$('preview').onclick=()=>target(q.arr.length)
$('hint').onclick=()=>{assist=!assist;$('hint').textContent=assist?'윤곽 끄기':'윤곽 힌트';score();target(idx)}
$('undo').onclick=()=>{cancel();let o=pieces.pop();if(o){scene.remove(o.m);cur={x:o.x,z:o.z,a:o.a,p:o.p}}score();refresh();guide()}
$('place').onclick=()=>{
 if(pieces.length>=200){$('msg').textContent='최대 200조각까지 쌓을 수 있어요.';return}if(!active||world||fall||!ready)return
 if(q.lesson){
  let t=q.arr[matched]
  if(cur.p!==t.p){hide();$('msg').textContent='조각 모양이 달라요. 아래 빛나는 나무를 다시 끌어 보세요.';return}
  if(!near(t,cur)){$('msg').textContent='아직 멀어요. 주황 자리로 조각 끝을 끌어 보세요.';return}
  if(!aligned(t,cur)){$('msg').textContent='노란 손잡이를 돌려 주황 조각과 방향을 맞춰요.';return}
  Object.assign(cur,{x:t.x,z:t.z,a:t.a});refresh()
 }
 hide()
 let m=new T.Mesh(geo[cur.p],mats[pieces.length%5]);let o={...cur,m};set(m,o);m.position.y+=2;m.castShadow=m.receiveShadow=true;scene.add(m);pieces.push(o)
 fall={o,start:performance.now()};$('msg').textContent='';refresh()
}
function land(){
 let o=fall.o;set(o.m,o);fall=null
 if(stable()){score();refresh();guide();$('msg').textContent='균형을 잡았어요.';return}
 world=new R.World({x:0,y:-1257,z:0});world.timestep=1/240;world.numSolverIterations=12
 world.createCollider(R.ColliderDesc.cylinder(1,44).setTranslation(0,-1,0).setFriction(.65))
 for(let t of pieces){t.body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(t.x,t.y,t.z).setRotation(t.m.quaternion));world.createCollider(R.ColliderDesc.cuboid(...dim[t.p].map(x=>x/2)).setFriction(.65),t.body)}
 elapsed=0;outline.visible=false;$('msg').textContent='균형이 깨졌어요. 되돌려서 받침 위치를 바꿔 보세요.';refresh()
}
$('center').onclick=()=>{show=!show;center();$('center').textContent=show?'중심 숨기기':'중심 보기'}
$('view').onclick=()=>look(0,6,110);$('topview').onclick=()=>look(0,110,.01)
$('iso').onclick=()=>look(65,62,94)
function change(v){if(world||fall)return;Object.assign(cur,v);for(let k of ['x','z'])cur[k]=Math.max(-25,Math.min(25,Math.round(cur[k]*4)/4));cur.a=(cur.a+360)%180;refresh()}
function hide(){if(active)$('msg').textContent='';active=false;$('dial').hidden=true;ghost.visible=false}
function dialPosition(){
 if(!active||$('dial').hidden)return
 let p=ghost.position.clone().project(camera),w=canvas.clientWidth,h=canvas.clientHeight
 $('dial').style.left=Math.max(81,Math.min(w-81,(1+p.x)*w/2))+'px'
 $('dial').style.top=Math.max(81,Math.min(h-81,(1-p.y)*h/2))+'px'
 let end=ghost.position.clone().add(new T.Vector3(Math.cos(cur.a*D),0,-Math.sin(cur.a*D))).project(camera)
 $('wheel').style.transform='rotate('+Math.atan2((p.y-end.y)*h,(end.x-p.x)*w)+'rad)'
}
function ray(e){let r=canvas.getBoundingClientRect(),a=new T.Raycaster;a.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);return a}
let dragging=null
function move(e){
 let a=ray(e),hit=a.intersectObjects([floor,...pieces.map(o=>o.m)])[0]
 if(!hit)return
 let pt=hit.point
 if(q.lesson){
  let t=q.arr[matched]
  if(!t)return
  pt=a.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-t.y),new T.Vector3)||pt
  change({x:pt.x,z:pt.z});return
 }
 if(hit.object!==floor){let t=pieces.find(o=>o.m===hit.object);pt=a.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-t.y-dim[t.p][1]/2),new T.Vector3)||pt}
 change({x:pt.x,z:pt.z})
}
function begin(e,p){
 if(world||fall||!ready||(q.lesson&&matched===q.arr.length))return
 e.stopImmediatePropagation();e.preventDefault();active=true;dragging=e.pointerId;ctrl.enabled=false
 $('dial').hidden=true;e.currentTarget.setPointerCapture(e.pointerId);change({p});move(e)
}
for(let b of document.querySelectorAll('[data-p]'))b.onpointerdown=e=>begin(e,+b.dataset.p)
canvas.addEventListener('pointerdown',e=>{if(active&&ray(e).intersectObject(ghost).length)begin(e,cur.p)},true)
window.addEventListener('pointermove',e=>{if(e.pointerId===dragging)move(e)})
function endDrag(e){if(e.pointerId!==dragging)return;dragging=null;ctrl.enabled=true;$('dial').hidden=false;dialPosition()}
window.addEventListener('pointerup',endDrag)
window.addEventListener('pointercancel',endDrag)
$('cancel').onclick=hide
let turn=null
function angle(e){let r=$('dial').getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)/D}
$('wheel').onpointerdown=e=>{e.preventDefault();$('wheel').setPointerCapture(e.pointerId);turn={id:e.pointerId,from:angle(e),a:cur.a}}
$('wheel').onpointermove=e=>{if(turn?.id!==e.pointerId)return;let a=Math.round(turn.a+turn.from-angle(e));if(Math.abs(a-15*Math.round(a/15))<=1)a=15*Math.round(a/15);change({a})}
$('wheel').onlostpointercapture=()=>turn=null
reset()

let clock
$('timer').onclick=()=>{if(clock){clearInterval(clock);clock=null;$('timer').textContent='⏱ 10분 도전';return}let end=Date.now()+600000;clock=setInterval(()=>{let n=Math.max(0,Math.ceil((end-Date.now())/1000));$('timer').textContent=n?'■ '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'시간 종료';if(!n){clearInterval(clock);clock=null}},200)}
let last=0,debt=0
renderer.setAnimationLoop(now=>{
 if(fall){let t=Math.max(0,now-fall.start)/1000;fall.o.m.position.y=fall.o.y+Math.max(0,2-628.5*t*t);if(t>.057)land()}
 if(world&&elapsed<720){debt+=Math.min(80,now-last)*.24;while(debt>=1&&elapsed<720){world.step();elapsed++;debt--}for(let o of pieces){o.m.position.copy(o.body.translation());o.m.quaternion.copy(o.body.rotation())}center()}else debt=0
 last=now;if(active)dialPosition();renderer.render(scene,camera);rr.render(rs,rc)
})

