const $=id=>document.getElementById(id),box=$('popup'),nav=$('nav'),room=$('room'),ed=$('editor')
let code='',data={},key=localStorage.festaKey||crypto.randomUUID(),version=0,mode='home',timer,last='',busy=false
localStorage.festaKey=key
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3600)}
async function api(action,o={}){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,key,action,...o})})
 const v=await r.json();if(!r.ok)throw Error(v.error);return v
}
window.addEventListener('unhandledrejection',e=>{toast(e.reason.message);busy=false})
function page(m){
 mode=m;version++;nav.replaceChildren();room.replaceChildren()
 document.body.classList.toggle('edit',m==='studio')
 for(const id of ['studio','home','room'])$(id).hidden=id!==m
}
function btn(label,fn,primary=false,target=nav){let b=document.createElement('button');b.textContent=label;b.onclick=fn;if(primary)b.className='primary';target.append(b);return b}
function modal(title,html){box.innerHTML='<h2>'+title+'</h2>'+html;box.showModal();btn('닫기',()=>box.close(),false,box)}
$('terms').onclick=()=>modal('이용약관','<p>교육용 설계와 대회에 이용하세요. 직접 만든 작품만 제출하고 친구의 별명이나 작품을 외부에 공유하지 마세요. 순위는 대회 화면의 시뮬레이션으로 결정합니다.</p>')
$('privacy').onclick=()=>modal('개인정보 처리방침','<p>별명, 작품명, 설계와 순위는 방 코드로 공유됩니다. 기기의 무작위 식별자는 방 관리와 본인 작품 확인에 사용합니다. 이름, 연락처 등 개인정보를 입력하지 마세요.</p><p>접수 중에는 제출 기기에서 작품을 삭제할 수 있고, 방을 만든 교사는 방을 삭제할 수 있어요. 방은 7일 후 접근이 종료되며 이후 새 방 생성 시 삭제됩니다. 교사 계정의 식별자는 해시값으로 변환해 대회 소유자를 구분합니다. 교사 로그인 쿠키는 최대 8시간 동안 유지됩니다. 기기 식별자는 브라우저 사이트 데이터를 지우면 삭제돼요.</p>')
function home(){page('home');const login=btn('🎓 내 대회 관리',dashboard);api('mine').then(d=>{if(d.teacher)login.textContent='🎓 내 대회 관리'});code='';$('recent').replaceChildren();if(localStorage.festaRoom)btn('최근 방 · '+localStorage.festaRoom,()=>join(localStorage.festaRoom),false,$('recent'))}
$('brand').onclick=()=>{if(!busy)home()}
async function dashboard(){
 const d=await api('mine')
 if(!d.teacher){location.replace('/');return}
 page('room')
 btn('로그아웃',async()=>{await api('logout');localStorage.removeItem('festaRoom');if(d.teacher==='platform'){window.top.location.href='/signout-with-chatgpt?return_to=%2F';return}location.replace('/')})
 room.innerHTML='<section class="panel"><div class="line"><h2>내 대회 관리</h2><strong>'+(d.teacher==='platform'?'ChatGPT 계정':d.teacher==='google'?'Google 계정':'교사 '+esc(d.teacher.split('-')[1]))+'</strong></div><p>학생에게는 7자리 참여 코드만 알려 주세요. 방은 7일간 유지됩니다. 공용 기기에서는 사용 후 로그아웃하세요.</p><form id="creator" style="padding:0"><input id="label" maxlength="30" required placeholder="대회 이름 · 예) 5학년 2반 롤링볼 대회" aria-label="대회 이름"><button class="purple">새 대회 만들고 참여 코드 발급</button></form></section><div id="myrooms"></div>'
 $('creator').onsubmit=async e=>{e.preventDefault();const label=$('label').value.trim();if(!label)return;const b=e.target.querySelector('button');b.disabled=true;try{await join((await api('create',{label})).code)}finally{b.disabled=false}}
 for(const r of d.rooms){
 const row=document.createElement('section');row.className='panel line'
 row.innerHTML='<div><h3>'+esc(r.label||'이전 대회')+'</h3><p>'+({open:'접수 중',race:'경기 중',done:'경기 종료'})[r.stage]+' · '+r.amount+'작품 · '+new Date(r.created+604800000).toLocaleDateString('ko-KR')+' 만료</p></div><strong>참여 코드　'+r.code+'</strong>'
 btn('코드 복사',async()=>{await navigator.clipboard.writeText(r.code);toast('참여 코드를 복사했어요.')},false,row)
 btn('관리하기',()=>join(r.code),true,row);$('myrooms').append(row)
 }
}
$('join').onsubmit=e=>{e.preventDefault();join($('code').value.trim())}
async function join(c){const d=await api('list',{code:c});code=c;data=d;localStorage.festaRoom=c;gallery()}
$('create').onclick=()=>studio()
async function studio(entry){
 if(entry&&!entry.mine)return;page('studio');btn(code?'← 작품 전시관':'← 첫 화면',()=>code?join(code):home())
 if(code)btn('작품 보내기 ↗',submit,true)
 if(!ed.src){await new Promise(resolve=>{ed.onload=resolve;ed.src='/board/index.html'})}
 if(entry){ed.contentWindow.restore(structuredClone(entry.design));localStorage['alias'+code]=entry.alias}
}
function submit(){
 const design=ed.contentWindow.design()
 if(countBalls(design)!==4)return toast('구슬을 정확히 4개 놓아 주세요. 현재 '+countBalls(design)+'개예요.')
 if(!eligible(design))return toast('출발 구슬 A 1개와 대기 구슬 B 3개가 필요해요.')
 modal('우리 반에 보내기','<form id="send"><p>별명과 작품이 참여 코드 '+code+'에 공개됩니다. 실명은 쓰지 마세요. 같은 기기에서 같은 별명으로 다시 보내면 교체됩니다.</p><input aria-label="별명" placeholder="별명" maxlength="12" required id="alias"><input aria-label="작품명" placeholder="작품 이름" maxlength="24" required id="title"><button class="purple">제출하기</button><p id="err" class="bad"></p></form>')
 $('alias').value=localStorage['alias'+code]||''
 $('send').onsubmit=async e=>{e.preventDefault();let name=$('alias').value.trim();try{await api('submit',{design,name,title:$('title').value.trim()});localStorage['alias'+code]=name;box.close();await join(code);toast('작품을 전시했어요!')}catch(err){$('err').textContent=err.message}}
}
function eligible(d){return countBalls(d)===4&&d.parts.filter(o=>o.k==='start').length===1}
function countBalls(d){return d.parts.filter(o=>['start','waiting'].includes(o.k)).length}
function watch(e){
 modal(esc(e.title),'<canvas class="watch"></canvas><p id="score"></p>')
 const canvas=box.querySelector('canvas'),player=sim(structuredClone(e.design),canvas)
 const replay=btn('▶ 다시 보기',play,true,box)
 function play(){
  replay.disabled=true
  player.launch()
  let then=performance.now(),debt=0
  function frame(now){
   if(!box.open||!canvas.isConnected)return
   debt+=Math.min(100,now-then)*.24;then=now
   let r
   while(debt>=1){r=player.step();debt--;if(r.status!=='go')break}
   if(r){
    player.render()
    $('score').textContent=r.hits+' / '+r.total+' 도착　'+(r.t/240).toFixed(2)+'초　'+({go:'',ok:'완주!',out:'구슬 이탈',collision:'구슬끼리 충돌',early:'구조물 작동 전 출발',timeout:'시간 초과'})[r.status]
    if(r.status!=='go'){replay.disabled=false;return}
   }
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 play()
}
function cards(race){
 const grid=$('grid')
 return data.entries.filter(e=>!race||eligible(e.design)).map((e,i)=>{
 const el=document.createElement('section');el.className='card';grid.append(el)
 el.innerHTML='<b class="slot">'+String(i+1).padStart(2,'0')+'</b><strong>'+esc(e.title)+'</strong><br><small>'+esc(e.alias)+' · 구슬 '+countBalls(e.design)+'개'+(!eligible(e.design)?' · 전시 전용':'')+'</small><canvas></canvas><div class="line"></div>'
 const sim1=sim(e.design,el.querySelector('canvas')),line=el.lastChild
 if(!race){
 btn('▶ 관람하기',()=>watch(e),true,line)
 if(e.mine&&data.stage==='open')btn('수정',()=>{if(!ed.src||!ed.contentWindow.design?.().parts.length||confirm('작업 중인 설계 대신 이 작품을 열까요?'))studio(e)},false,line)
 if((data.host||e.mine)&&data.stage==='open')btn('삭제',async()=>{if(confirm('이 작품을 삭제할까요?')){await api('remove',{id:e.id});await join(code)}},false,line)
 }
 return {...e,el,line,sim:sim1}
 })
}
function gallery(){
 page('room');last=JSON.stringify(data)
 if(data.host)btn('내 대회 관리',dashboard);btn('대회 공간 →',arena);btn('＋ 작품 만들기',()=>studio(),true)
 room.innerHTML='<section class="panel"><div class="line"><h2>'+esc(data.label||'우리 반 전시관')+' · '+data.entries.length+'점</h2><strong>참여 코드　'+code+'</strong></div><p>'+(data.stage==='open'?'접수 중 · 출발 A 1개, 대기 B 3개와 도착통을 설치하세요. 친구 작품은 관람만 가능해요.':'접수 마감 · 대회 공간에서 결과를 확인하세요.')+'</p><div class="line" id="actions"></div></section><div class="grid" id="grid"></div>'
 btn('새로고침',()=>join(code),false,$('actions'))
 if(data.host)btn('방 삭제',async()=>{if(confirm('모든 작품과 기록을 삭제할까요?')){await api('delete');localStorage.removeItem('festaRoom');home()}},false,$('actions'))
 if(!data.entries.length)$('grid').innerHTML='<p>첫 작품을 기다리고 있어요. 출발 A 1개, 대기 B 3개와 도착통을 넣고 작품을 보내세요.</p>'
 cards(false)
}
function arena(){
 page('room');last=JSON.stringify(data)
 btn('← 작품 전시관',()=>join(code))
 room.innerHTML='<section class="panel"><div class="line"><h2>🏆 롤링볼 대회 · '+data.entries.filter(e=>eligible(e.design)).length+'팀</h2><strong>참여 코드　'+code+'</strong></div><p>A 1개만 출발! 지레나 카트 등 움직이는 구조물로 B 3개를 출발시키세요. 구슬끼리 닿거나 B가 먼저 움직이면 실패예요. 마지막 구슬이 가장 늦게 도착하면 1등! 한 개라도 이탈하거나 180초 안에 모두 도착하지 못하면 실패예요. 같은 기록은 공동 순위입니다.</p><div class="line" id="actions"></div><div id="rank"></div></section><div class="grid" id="grid"></div>'
 const a=$('actions'),teams=cards(true)
 if(data.host){
 btn(data.stage==='open'?'모두 동시에 출발':'다시 경기하기',start,true,a).disabled=!teams.length
 if(data.stage!=='open')btn('접수 다시 열기',async()=>{await api('open');await join(code)},false,a)
 }else a.textContent=data.stage==='race'?'경기 중 · 선생님 화면을 보세요. 결과가 자동으로 표시됩니다.':data.stage==='open'?'선생님의 출발 신호를 기다려요.':'경기 종료'
 if(data.results)rank(teams,data.results)
}
function rank(teams,results){
 const list=teams.map(q=>({...q,...results.find(r=>r.id===q.id)})).sort((a,b)=>(b.status==='ok'?b.t:0)-(a.status==='ok'?a.t:0))
 let pos=0
 $('rank').innerHTML='<ol>'+list.map((q,i)=>{
 let ok=q.status==='ok'
 if(!i||q.t!==list[i-1].t)pos=i+1
 let text=ok?pos+'위 · '+(q.t/240).toFixed(3)+'초':q.status==='out'?'실패 · 구슬 이탈':q.status==='collision'?'실패 · 구슬 충돌':q.status==='early'?'실패 · 구조물 작동 전 출발':'실패 · 시간 초과'
 q.line.textContent=text;q.line.className=ok?'good':'bad'
 if(ok&&pos===1)q.el.classList.add('win')
 return '<li class="'+(ok&&pos===1?'champ':'')+'">'+text+'　'+esc(q.alias)+' · '+esc(q.title)+'</li>'
 }).join('')+'</ol>'
}
async function start(){
 if(busy)return
 busy=true;await api('lock');data=await api('list');page('room')
 room.innerHTML='<section class="panel"><div class="line"><h2 id="clock">준비</h2><span id="progress"></span></div><div id="rank"></div></section><div class="grid" id="grid"></div>'
 const teams=cards(true),id=version
 btn('경기 중단',async()=>{if(confirm('중단하고 접수를 다시 열까요?')){version++;busy=false;await api('open');await join(code)}})
 for(let n=3;n;n--){if(version!==id)return;$('clock').textContent=n+'초 후 동시 출발';await new Promise(r=>setTimeout(r,1000))}
 if(version!==id)return
 teams.forEach(q=>q.sim.launch())
 let tick=0,then=performance.now(),debt=0
 async function frame(now){
 if(id!==version)return
 debt+=Math.min(now-then,120)*.24;then=now
 const until=performance.now()+22
 while(debt>=1&&performance.now()<until){
 tick++;debt--
 for(const q of teams)if(!q.result||q.result.status==='go'){q.result=q.sim.step();q.dirty=true}
 }
 let done=0
 for(const q of teams){
 if(!q.result)continue
 const r=q.result
 if(q.dirty){q.sim.render();q.dirty=false}
 if(r.status!=='go')done++
 q.line.textContent=r.hits+'/'+r.total+' 도착 · '+({go:'진행 중',out:'이탈 실패',ok:(r.t/240).toFixed(3)+'초',collision:'구슬끼리 충돌',early:'구조물 작동 전 출발',timeout:'시간 초과'})[r.status]
 }
 $('clock').textContent=(tick/240).toFixed(2)+'초';$('progress').textContent=done+' / '+teams.length+' 종료'
 if(done<teams.length)return requestAnimationFrame(frame)
 const results=teams.map(q=>({id:q.id,...q.result}))
 $('clock').textContent='🏆 최종 순위';rank(teams,results);nav.replaceChildren()
 const save=async()=>{await api('finish',{results});busy=false;nav.replaceChildren();btn('대회 공간',()=>join(code).then(arena))}
 try{await save()}catch{busy=false;btn('결과 저장 재시도',save)}
 }
 requestAnimationFrame(frame)
}
setInterval(async()=>{if(!$('grid')||mode!=='room'||busy||box.open)return
 const v=version;try{const d=await api('list');if(v===version&&!busy&&JSON.stringify(d)!==last){data=d;$('rank')?arena():gallery()}}catch{}},6000)
home()

