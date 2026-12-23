import {build} from 'esbuild'
import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
let files={}
for(let p of fs.readdirSync('client',{recursive:true}))if(fs.statSync('client/'+p).isFile())files['/'+p.replaceAll('\\','/')]=read('client/'+p)
const s=files['/board/board.js']
files['/board/index.html']=files['/board/index.html'].replace(/<a\s+href="..\/..\/\?classic"[\s\S]*?<\/a\s*>/,'').replace(/<p>롤링볼 공방은 회원[\s\S]*?<\/p>\s*<p>GitHub[\s\S]*?<\/p>/,'<p>제출한 별명, 작품명과 설계는 참여 코드가 있는 사람에게 공개됩니다. 접수 중에는 제출한 기기에서 삭제할 수 있습니다. 방은 7일 뒤 만료됩니다.</p>')
files['/board/board.js']+='\nwindow.design=()=>({parts,size:boardW+"x"+boardH});window.restore=d=>{setBoardSize(...d.size.split("x").map(Number));loadParts(d.parts)}'
const check=s.slice(s.indexOf('const catalog'),s.indexOf('let parts'))+s.slice(s.indexOf('function valid'),s.indexOf('function checkpoint'))
const core=s.slice(s.indexOf('const { Engine'),s.indexOf('function renderRecords'))+s.slice(s.indexOf('const colors'),s.indexOf('function draw()'))
files['/sim.js']='function sim(d,canvas){const c=canvas.getContext("2d");'+core+`
 function renderRecords(){}
 parts=d.parts;[boardW,boardH]=d.size.split("x").map(Number)
 canvas.width=560;canvas.height=420
 function render(){
 c.resetTransform();c.fillStyle="#fff9e9";c.fillRect(0,0,560,420)
 const scale=Math.min(550/boardW,410/boardH)
 c.translate((560-boardW*scale)/2,(420-boardH*scale)/2);c.scale(scale,scale)
 c.strokeStyle="#cbbca5";c.strokeRect(0,0,boardW,boardH);parts.forEach(paint)
 if(engine)for(const b of balls)if(!b.done)marble(b.position.x,b.position.y,b.waiting?"#36a7ee":"#ff6727",Math.max(10,5/scale))
 }
 render()
 return {render,launch,step(){
 tick()
 const escaped=balls.filter(b=>b.done).length>hits
 return {hits,total:balls.length,t:Math.round(time*240),status:engine.foul?(engine.foul==='구슬끼리 충돌'?'collision':'early'):escaped?'out':hits===balls.length?'ok':time>=180?'timeout':'go'}
 }}
}`
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true})
fs.cpSync('drizzle','dist/drizzle',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const source='const files='+JSON.stringify(files)+';function check(arr){'+check+'return valid(arr)}\\n'.replace('\\n','\n')+read('worker/api.js')
await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,platform:'browser',format:'esm',target:'es2022',outfile:'dist/server/index.js'})


