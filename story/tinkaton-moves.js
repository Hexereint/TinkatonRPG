// One Tinkaton learnset and targeting engine for the native prologue and Act I.
// Numeric IDs 1 and 2 retain compatibility with existing saves.
const TinkatonMoves=(()=>{
 const rows=[
  [1,1,'Rock Smash',3,1.2,'Rock','line',2,'Strike two tiles ahead. Breaks ice walls.','Rock Smash'],
  [2,5,'Brutal Swing',5,1,'Dark','ring',1,'Strike the eight surrounding tiles.','Brutal Swing'],
  [3,8,'Rock Throw',5,1.35,'Rock','first',4,'Throw a rock up to 4 tiles. Hits the first enemy.','Boulder'],
  [4,11,'Metal Claw',4,1.45,'Steel','fan',1,'Rake across three tiles in front.','Steel Slash'],
  [5,14,'Slam',5,1.5,'Normal','leap',2,'Leap up to 2 tiles and smash around the landing.','Rock Smash'],
  [6,16,'Bulldoze',7,1.6,'Ground','rush',6,'Rush up to 6 tiles; knock back the first enemy up to 3 tiles. Wall collisions stun regular enemies.','Quake'],
  [7,17,'Hammer Arm',6,1.9,'Fighting','line',2,'Crush two tiles in front.','Hammer Arm'],
  [8,20,'Flash Cannon',7,1.9,'Steel','line',5,'Fire a piercing beam through up to 5 tiles.','Flash Cannon'],
  [9,23,'Ice Hammer',9,1.6,'Ice','ice',2,'Place a 3-tile ice wall 1–2 tiles away for 3 turns. Push enemies forward 1.','Ice Beam'],
  [30,26,'Play Rough',7,2,'Fairy','fan',1,'Hit three tiles across the front, knocking enemies back 1.','Shadow Claw'],
  [31,29,'Wood Hammer',10,1.75,'Grass','wood',2,'Place three wooden pillars in a line starting 1–2 tiles away, for 4 turns. Push enemies sideways.','Power Whip'],
  [32,32,'Stone Edge',9,2.15,'Rock','blast',4,'Raise stone spikes in a plus shape centred up to 4 tiles away.','Rock Slide'],
  [33,35,'Dragon Hammer',10,2.4,'Dragon','slam',2,'Crush a 3×2 area in front.','Dragon Hammer'],
  [34,38,'Heavy Slam',12,2.55,'Steel','leap',4,'Leap up to 4 tiles and smash around the landing. Slam stays learned.','Heavy Slam'],
  [35,41,'Earthquake',14,2.65,'Ground','ring',2,'Shake all reachable tiles within 2 of you.','Quake'],
  [36,44,'Crabhammer',10,2.8,'Water','line',2,'Crush two tiles in front, with an extra 15 percentage points of crit chance.','Water Hammer'],
  [37,47,'Double Iron Bash',14,1.55,'Steel','slam',2,'Strike twice across a 3×2 area. Each hit rolls critical separately.','Double Iron Bash'],
  [38,50,'Gigaton Hammer',20,4,'Steel','slam',3,'Crush a 3×3 area ahead. Temporary terrain shatters for splash damage. Cannot cast on consecutive turns.','Gigaton Hammer'],
 ]
 const all=rows.map(([id,level,name,mp,power,type,shape,range,desc,fx])=>({id,level,name,mp,power,type,shape,range,desc,fx}))
 const byId=Object.fromEntries(all.map(m=>[m.id,m]))
 const get=id=>byId[id]
 const plus=([x,y],[dx,dy],k=1)=>[x+dx*k,y+dy*k]
 const dist=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))
 const key=p=>p.join(',')
 const unique=xs=>[...new Map(xs.map(p=>[key(p),p])).values()]
 const targeted=id=>['ice','wood','leap','blast'].includes(get(id)?.shape)
 const cardinal=(x,y)=>Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)||-1]
 function trace(a,b,open){
  const steps=dist(a,b)
  let prev=a
  for(let i=1;i<=steps;i++){
   const p=a.map((v,j)=>v+Math.round((b[j]-v)*i/steps))
   if(!open(p)||p[0]!==prev[0]&&p[1]!==prev[1]&&(!open([prev[0],p[1]])||!open([p[0],prev[1]])))return false
   prev=p
  }
  return true
 }
 const square=(at,n)=>Array.from({length:(2*n+1)**2},(_,i)=>[at[0]+i%(2*n+1)-n,at[1]+Math.floor(i/(2*n+1))-n])
 const around=(at)=>[at,plus(at,[1,0]),plus(at,[-1,0]),plus(at,[0,1]),plus(at,[0,-1])]
 function plan(id,{at,dir,cursor,floor,blocked=()=>false,terrain=()=>null,unit=()=>null,occupied=()=>false,large=()=>false}){
  const m=get(id)
  if(!m)return {cells:[],pushes:[],walls:[],breaks:[],splash:[],landing:null,dir}
  const shape=m.shape
  const result={cells:[],pushes:[],walls:[],breaks:[],splash:[],landing:null,dir}
  const open=p=>floor(p)&&!blocked(p)
  const canBreak=p=>{const wall=terrain(p);return wall&&(id===38||id===1&&wall.kind==='ice')}
  const lineOpen=p=>open(p)&&(!terrain(p)||canBreak(p))
  let d=dir,side=[-d[1],d[0]]
  if(['ice','wood'].includes(shape)){
   if(cursor&&(!dist(at,cursor)||dist(at,cursor)>2))return result
   const dv=cursor&&cursor.some((x,i)=>x!==at[i])?cursor.map((x,i)=>x-at[i]):d
   d=cardinal(...dv);side=[-d[1],d[0]];result.dir=d
   const n=(cursor&&dist(at,cursor))||1,start=plus(at,d,n)
   const layout=(shape==='ice'?[-1,0,1]:[0,1,2]).map(k=>plus(start,shape==='ice'?side:d,k))
   if(!layout.every(p=>trace(at,p,q=>open(q)&&!terrain(q))))return result
   const displacements=[]
   const starts=new Set(layout.map(key)),reserved=new Set()
   const placement=[...layout].reverse()
   for(const cell of placement){
    const victim=unit(cell)
    if(occupied(cell)||large(victim))return result
    if(!victim)continue
    const preferred=shape==='ice'?[d]:[side,side.map(n=>-n)]
    const dest=preferred.map(v=>plus(cell,v)).find(p=>open(p)&&!terrain(p)&&!occupied(p)&&!starts.has(key(p))&&!reserved.has(key(p))&&!unit(p))
    if(!dest)return result
    reserved.add(key(dest));displacements.push({from:cell,to:dest})
   }
   result.cells=layout;result.walls=layout;result.pushes=displacements
   return result
  }
  if(shape==='leap'){
   const dest=cursor||plus(at,d,m.range)
   if(dist(at,dest)<1||dist(at,dest)>m.range||!trace(at,dest,p=>open(p)&&!terrain(p))||unit(dest)||occupied(dest))return result
   result.landing=dest
   result.dir=d=dest.map((x,i)=>Math.sign(x-at[i]))
   result.cells=square(dest,1).filter(p=>key(p)!==key(dest)&&key(p)!==key(at)&&trace(dest,p,lineOpen))
  }else if(shape==='blast'){
   const c=cursor||plus(at,d,m.range)
   if(!dist(at,c)||dist(at,c)>m.range||!trace(at,c,lineOpen))return result
   result.cells=around(c).filter(p=>key(p)!==key(at)&&trace(c,p,lineOpen))
  }else if(shape==='ring'){
   result.cells=square(at,m.range).filter(p=>key(p)!==key(at)&&trace(at,p,lineOpen))
  }else if(shape==='fan'||shape==='slam'){
   // Rotate the footprint into the closest cardinal axis; keep a neat 3-wide rectangle.
   // Diagonal fan attacks use the three adjacent tiles around the chosen diagonal.
   if(shape==='fan'&&d.every(Boolean))result.cells=[plus(at,[d[0],0]),plus(at,d),plus(at,[0,d[1]])].filter(p=>trace(at,p,lineOpen))
   else if(id===38&&d.every(Boolean))result.cells=square(plus(at,d,2),1).filter(p=>trace(at,p,open))
   else {
    d=cardinal(...d);result.dir=d;side=[-d[1],d[0]]
    const out=[]
    for(let k=1;k<=m.range;k++)for(let i=-1;i<=1;i++){
     const p=plus(plus(at,d,k),side,i)
     if(trace(at,p,q=>open(q)&&(id===38||!terrain(q))))out.push(p)
    }
    result.cells=out
   }
  }else{
   const cells=[]
   for(let k=1;k<=m.range;k++){
    const p=plus(at,d,k),last=plus(at,d,k-1)
    if(!trace(last,p,lineOpen))break
    if(shape==='rush'&&occupied(p))break
    cells.push(p)
    if(shape==='rush'||shape==='first'){
     if(unit(p)||terrain(p))break
     if(shape==='rush')result.landing=p
    }
    if(terrain(p)||unit(p)?.chest)break
   }
   result.cells=cells
  }
  result.breaks=result.cells.filter(canBreak)
  if(id===38)result.splash=unique(result.breaks.flatMap(p=>around(p)).filter(p=>key(p)!==key(at)&&open(p)))
  if(shape==='rush'||id===30){
   const reserved=new Set()
   for(const from of result.cells){
    const victim=unit(from)
    if(!victim||large(victim))continue
    const step=id===30?from.map((x,i)=>Math.sign(x-at[i])):d
    let to=from,collision=false
    for(let i=1;i<=(id===30?1:3);i++){
     const p=plus(from,step,i)
     if(!trace(to,p,q=>open(q)&&!terrain(q))||unit(p)||occupied(p)||reserved.has(key(p))){
      collision=!open(p)||!!terrain(p)||!trace(to,p,q=>open(q)&&!terrain(q))
      break
     }
     to=p
    }
    reserved.add(key(to));result.pushes.push({from,to,stun:shape==='rush'&&collision})
   }
  }
  return result
 }
 function draw(g,project,at,kind,ghost=false){
  const [x,y]=at,cs=[[-.43,-.35],[.43,-.35],[.43,.38],[-.43,.38]].map(([a,b])=>project(x+a,y+b))
  const z=Math.max(8,Math.hypot(cs[1].x-cs[0].x,cs[1].y-cs[0].y)*.53)
  const top=cs.map((p,i)=>({x:p.x+(i===0||i===3?3:-3),y:p.y-z}))
  const poly=(ps,color,stroke)=>{g.beginPath();ps.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=color;g.fill();g.strokeStyle=stroke;g.stroke()}
  const ice=kind==='ice'
  g.save();g.globalAlpha=ghost?.48:.95;g.lineWidth=1.3
  poly([cs[2],cs[3],top[3],top[2]],ice?'#548fc2':'#8d5230',ice?'#b4e8fc':'#ce8a49')
  poly([cs[1],cs[2],top[2],top[1]],ice?'#347196':'#633822',ice?'#a1d4ed':'#b4773b')
  poly(top,ice?'#bcf5ff':'#c48c58',ice?'#edffff':'#f0bd72')
  g.restore()
 }
 return {all,get,targeted,plan,trace,draw,dist,key}
})()
