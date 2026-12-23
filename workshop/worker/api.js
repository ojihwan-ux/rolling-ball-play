import {createRemoteJWKSet,jwtVerify} from 'jose'
const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')}
function sessionReply(token){
 const res=reply({ok:true})
 res.headers.set('Set-Cookie','__Host-festa='+token+'; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age='+(token?28800:0))
 return res
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const error=(msg='다시 시도해 주세요.')=>reply({error:msg},400)
export default {async fetch(req,env){
 const url=new URL(req.url),path=url.pathname
 if(path!='/api'){
 if(path!=='/'&&path!=='/index.html'&&Object.hasOwn(files,path)){
  const token=req.headers.get('cookie')?.match(/(?:^|; *)__Host-festa=([^;]+)/)?.[1]
  const user=token&&await env.DB.prepare('SELECT teacher FROM sessions WHERE digest=? AND expires>?').bind(await hash(token),Date.now()).first()
  if(!user?.teacher?.startsWith('google:'))return Response.redirect(url.origin+'/',302)
 }
 const key=path==='/'?'/index.html':path
 if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
 return new Response(files[key],{headers:{'Content-Type':(key.endsWith('js')?'text/javascript':key.endsWith('css')?'text/css':key.endsWith('html')?'text/html':'text/plain')+'; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff'}})
 }
 try{
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')||+req.headers.get('content-length')>150000)return error()
 const {action,credential,secret,label,code,key,name,title,design,id,results}=await req.json()
 if(!/^[a-f0-9-]{36}$/.test(key))return error()
 const db=env.DB,sql=(s,...a)=>db.prepare(s).bind(...a),now=Date.now(),cutoff=now-604800000

 const cookie=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('__Host-festa='))?.split('=')[1]
 const digest=cookie?await hash(cookie):''
 const session=digest&&await sql('SELECT teacher FROM sessions WHERE digest=? AND expires>?',digest,now).first()
 const teacher=session?.teacher
 const client=env.GOOGLE_CLIENT_ID||''
 if(!teacher?.startsWith('google:')&&!['portal','providers','google','logout'].includes(action))return error('먼저 Google 계정으로 로그인해 주세요.')
 if(action==='portal')return reply({client,signed:teacher?.startsWith('google:')||false})
 if(action==='providers')return reply({client})
 if(action==='google'){
 if(req.headers.get('origin')!==url.origin)return error('로그인 요청을 확인할 수 없습니다.')
 let owner
 if(!client||!credential)return error('Google 연결 정보를 확인하세요.')
 try{
 const {payload}=await jwtVerify(credential,googleKeys,{algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],audience:client,requiredClaims:['exp','iat','sub'],maxTokenAge:'10m'})
 if(!payload.sub||payload.azp&&payload.azp!==client)return error('계정을 확인할 수 없습니다.')
 owner='google:'+await hash(payload.sub)
 }catch{return error('Google 계정을 확인하지 못했어요. 다시 로그인하세요.')}
 const token=crypto.randomUUID()+crypto.randomUUID()
 await db.batch([sql('DELETE FROM sessions WHERE expires<=? OR digest=?',now,digest),sql('INSERT INTO sessions VALUES(?,?,?)',await hash(token),owner,now+28800000)])
 return sessionReply(token)
 }
 if(action==='logout'){await sql('DELETE FROM sessions WHERE digest=?',digest).run();return sessionReply('')}
 if(action==='mine'){
 if(!teacher)return reply({teacher:null})
 const rows=await sql('SELECT code,label,created,stage,(SELECT COUNT(*) FROM entries WHERE room=code) AS amount FROM rooms WHERE host=? AND created>? ORDER BY created DESC',teacher,cutoff).all()
 return reply({teacher:teacher.split(':')[0],rooms:rows.results})
 }
 if(action==='create'){
 if(!teacher)return error('교사 로그인이 필요합니다.')
 if(typeof label!=='string'||!label.trim()||label.length>30)return error('대회 이름을 입력하세요.')

 const room=String(1000000+crypto.getRandomValues(new Uint32Array(1))[0]%9000000)
 await db.batch([sql("DELETE FROM entries WHERE room IN(SELECT code FROM rooms WHERE created<?)",cutoff),sql("DELETE FROM rooms WHERE created<?",cutoff),sql("INSERT INTO rooms(code,host,created,label) VALUES(?,?,?,?)",room,teacher,now,label.trim())])
 return reply({code:room})
 }
 if(!/^\d{7}$/.test(code))return error('일곱 자리 코드를 입력하세요.')
 const room=await sql('SELECT * FROM rooms WHERE code=? AND created>?',code,cutoff).first()
 if(!room)return error('방을 찾지 못했어요. 코드를 확인해 주세요.')
 const host=!!teacher&&room.host===teacher
 if(action==='list'){
 const rows=(await sql('SELECT id,alias,title,design,author=? AS mine FROM entries WHERE room=? ORDER BY rowid',key,code).all()).results
 return reply({host,label:room.label,stage:room.stage,results:JSON.parse(room.results||'null'),entries:rows.map(r=>({...r,design:JSON.parse(r.design)}))})
 }
 if(action==='submit'){
 if(room.stage!=='open')return error('현재 접수가 닫혀 있어요.')
 if(![name,title].every(x=>typeof x==='string'&&x.trim()&&x.length<=24))return error('별명과 작품명을 확인하세요.')
 if(!design||!['800x700','1000x800','1200x900','1600x1100'].includes(design.size)||!check(design.parts))return error('설계에 잘못된 부품이 있어요.')
 if(design.parts.filter(o=>['start','waiting'].includes(o.k)).length!==4)return error('구슬은 정확히 4개가 필요해요.')
 if(design.parts.filter(o=>o.k==='start').length!==1)return error('출발 구슬 A 1개와 대기 구슬 B 3개를 놓아 주세요.')
 if(!design.parts.some(o=>o.k==='goal'))return error('구슬과 도착통을 모두 놓아 주세요.')
 if(design.parts.some(o=>Object.values(o).some(v=>typeof v!=='number'&&v!==o.k)))return error('부품을 확인하세요.')
 const saved=await sql("INSERT INTO entries(id,room,alias,title,design,author) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM entries WHERE room=?)<40 AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND stage='open') ON CONFLICT(room,alias) DO UPDATE SET title=excluded.title,design=excluded.design WHERE author=excluded.author",crypto.randomUUID(),code,name,title,JSON.stringify(design),key,code,code).run()
 if(!saved.meta.changes)return error('이미 사용 중인 별명이거나 접수가 끝났어요. 최대 40작품입니다.')
 }else if(action==='remove'&&room.stage==='open'){
 const removed=await sql("DELETE FROM entries WHERE room=? AND id=? AND (author=? OR ?=1) AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND stage='open')",code,id,key,+host,code).run()
 if(!removed.meta.changes)return error('본인 작품만 삭제할 수 있어요.')
 }else if(!host)return error('방을 개설한 교사만 가능합니다.')
 else if(action==='delete')await db.batch([sql('DELETE FROM entries WHERE room=?',code),sql('DELETE FROM rooms WHERE code=?',code)])
 else if(action==='lock'||action==='open')await sql('UPDATE rooms SET stage=?,results=NULL WHERE code=?',action==='lock'?'race':'open',code).run()
 else if(action==='finish'&&room.stage==='race'&&Array.isArray(results)&&results.length<=40)await sql("UPDATE rooms SET stage='done',results=? WHERE code=?",JSON.stringify(results),code).run()
 else return error()
 return reply({ok:true})
 }catch(e){return error('처리하지 못했어요. 입력을 확인하고 다시 시도하세요.')}
}}
