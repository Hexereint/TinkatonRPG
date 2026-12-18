// A turn is the warning displayed before one committed player action.
export const moves={
 Bisharp:{'Psycho Cut':[6,22],Slash:[5,27],'Crosscut Command':[9,12],Guillotine:[11,45]},
 Swampert:{'Muddy Water':[8,12],'Mud Bomb':[5,0],'Rock Slide':[6,15],
 'Hammer Arm':[6,24],'Reckless Charge':[11,29]},
 Dhelmise:{'Anchor Shot':[7,15],'Iron Head':[5,20],'Power Whip':[3,18],'Brutal Swing':[7,28],Rupture:[12,18]}
}
const add=([x,y],[a,b],i=1)=>[x+a*i,y+b*i]
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
const offsets=[-1,0,1]
export const tint=(w,t)=>w.due-t>=2?0xffdc23:w.due>t?0xff8617:0xf22537
export function pattern(name,{body,target,guards=[],floor,empty=floor,random=Math.random},pass=1){
 const [x,y]=body[0],dx=target[0]-x,dy=target[1]-y
 const f=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)||1]
 const side=[-f[1],f[0]],dot=p=>p[0]*f[0]+p[1]*f[1]
 const face=body.filter(p=>dot(p)===Math.max(...body.map(dot)))
 const row=(i,lanes=offsets)=>lanes.map(j=>add(add(face[0],f,i),side,j))
 const valid=p=>floor(p)&&!body.some(q=>same(q,p))
 const rows=[1,2,3,4].map(i=>row(i).filter(valid))
 let cells=[],lanes=[],pullLanes=[]
 switch(name){
 case 'Psycho Cut':cells=[1,2,3,4].map(i=>add(face[0],f,i));break
 case 'Slash':cells=row(1,[-1,1]);break
 case 'Guillotine':cells=row(1,[0]);break
 case 'Crosscut Command':
  for(const g of guards){
   const dir=g.post.map(n=>Math.sign(n)*(pass===1?-1:1))
   const line=[-3,-2,-1,0,1,2].map(i=>add(target,dir,i))
   // Stop at the first obstruction on either side of the snapshot.
   let lo=3,hi=3
   if(!valid(target))continue
   while(lo>0&&valid(line[lo-1]))lo--
   while(hi<5&&valid(line[hi+1]))hi++
   lanes.push({key:g.key,dir,cells:line.slice(lo,hi+1)})
  }
  cells=lanes.flatMap(l=>l.cells);break
 case 'Muddy Water':cells=rows[pass-1];break
 case 'Mud Bomb':{
  const pool=offsets.flatMap(a=>offsets.map(b=>add(target,[a,b]))).filter(p=>!same(p,target)&&valid(p)&&empty(p))
  while(pool.length&&cells.length<4)cells.push(...pool.splice(Math.floor(random()*pool.length),1))
  break
 }
 case 'Rock Slide':cells=[target,...[[1,0],[-1,0],[0,1],[0,-1]].map(v=>add(target,v))];break
 case 'Hammer Arm':cells=rows.slice(0,2).flat();break
 case 'Reckless Charge':cells=rows.flat();break
 case 'Anchor Shot':{
  const tips=row(4).concat(row(3,[-2,2]))
  for(const tip of tips){
   const start=face.reduce((best,p)=>Math.abs(p[0]-tip[0])+Math.abs(p[1]-tip[1]) < Math.abs(best[0]-tip[0])+Math.abs(best[1]-tip[1]) ? p : best)
   const along=dot(tip)-dot(start)
   pullLanes.push(Array.from({length:along},(_,i)=>start.map((v,k)=>v+Math.round((tip[k]-v)*(i+1)/along))))
  }
  const shot=anchorCoverage(pullLanes,valid)
  cells=shot.cells;pullLanes=shot.lanes
  break
 }
 case 'Brutal Swing':
  cells=body.flatMap(p=>offsets.flatMap(a=>offsets.map(b=>add(p,[a,b]))));break
 case 'Iron Head':cells=face.map(p=>add(p,f));break
 case 'Rupture':cells=ruptureRing(body,pass,valid);break
 case 'Power Whip':cells=[1,2,3,4,5].flatMap(i=>row(i,[-1,1]));break
 }
 return {name,pass,lanes,pullLanes,forward:f,move:name==='Reckless Charge'?4:0,
  cells:[...new Map(cells.filter(valid).map(p=>[String(p),p])).values()]}
}
// One Chebyshev shell outside the original occupied footprint, never a filled square.
export function ruptureRing(body,depth,floor){
 if(!body.length||!Number.isInteger(depth)||depth<1||depth>3)return []
 const xs=body.map(p=>p[0]),zs=body.map(p=>p[1]),cells=[]
 for(let z=Math.min(...zs)-depth;z<=Math.max(...zs)+depth;z++){
  for(let x=Math.min(...xs)-depth;x<=Math.max(...xs)+depth;x++){
   const at=[x,z]
   if(floor(at)&&Math.min(...body.map(p=>Math.max(Math.abs(x-p[0]),Math.abs(z-p[1]))))===depth)cells.push(at)
  }
 }
 return cells
}
// The endpoint deals damage. The rest of the tether only pulls.
export function anchorCoverage(lanes=[],canPass){
 const clipped=lanes.filter(line=>line.length&&line.every(canPass))
 const unique=ps=>[...new Map(ps.map(p=>[String(p),p])).values()]
 return {lanes:clipped,cells:unique(clipped.map(l=>l.at(-1))),pull:unique(clipped.flat())}
}
// Resolve frontmost units first, without crossing blockers or occupied cells.
export function anchorPull(lanes,units,canEnter,canCross){
 const swept=new Map()
 for(const lane of lanes)lane.forEach((at,i)=>{
  const paths=swept.get(String(at))??[]
  paths.push(lane.slice(0,i).reverse())
  swept.set(String(at),paths)
 })
 const candidates=units.filter(u=>swept.has(String(u.at))).sort((a,b)=>
  Math.min(...swept.get(String(a.at)).map(p=>p.length))-Math.min(...swept.get(String(b.at)).map(p=>p.length)))
 const taken=new Map(units.map(u=>[String(u.at),u])),moves=[]
 for(const u of candidates){
  if(u.anchored)continue
  let best=u.at,steps=0
  for(const path of swept.get(String(u.at))){
   let at=u.at,count=0
   for(const to of path){
    const neighbor=taken.get(String(to))
    if(neighbor&&neighbor!==u||!canEnter(to,u)||!canCross(at,to))break
    at=to;count++
   }
   if(count>steps){best=at;steps=count}
  }
  if(steps){taken.delete(String(u.at));taken.set(String(best),u);moves.push({unit:u,to:best})}
 }
 return moves
}
export const dhelmiseCanAct=t=>t>=2
export function schedule(clock,kind,t,ctx){
 if(kind==='Dhelmise'&&!dhelmiseCanAct(t))return null
 if(clock.turn===t)return clock.warning
 clock.turn=t
 const last=clock.warning,table=moves[kind],used=clock.used??={}
 if(last?.due>=t)return last
 // The remaining Rupture pulses own their warning turns, not Dhelmise’s movement.
 if(clock.wave?.rows[0]?.name==='Rupture'&&t<clock.wave.start+clock.wave.rows.length)return clock.warning=null
 const ready=n=>used[n]==null||t>=used[n]+table[n][0]
 function select(w,delay=0){
  return clock.warning={...w,due:t+delay,damage:table[w.name][1]}
 }
 if(last?.name==='Crosscut Command'&&last.pass===1&&ctx.guards.length){
  const w=pattern(last.name,ctx,2)
  if(w.cells.length)return select(w)
 }
 if(ctx.disabled)return clock.warning=null
 const candidates=Object.keys(table).filter(n=>n!=='Brutal Swing'&&ready(n))
 candidates.sort((a,b)=>(used[a]??-1)-(used[b]??-1))
 if(last?.name==='Anchor Shot'&&ready('Brutal Swing'))candidates.unshift('Brutal Swing')
 for(const name of candidates){
  const w=pattern(name,ctx)
  if(!w.cells.length)continue
  if(name==='Muddy Water'||name==='Rupture'){
   // Snapshot the footprint at cast time. Movement cannot move a pending hazard.
   const passes=name==='Rupture'?[2,3]:[2,3,4]
   const origin=ctx.body.reduce((p,v)=>[p[0]+v[0]/ctx.body.length,p[1]+v[1]/ctx.body.length],[0,0])
   clock.wave={start:t,damage:table[name][1],rows:[w,...passes.map(pass=>pattern(name,ctx,pass))].map(row=>({...row,origin}))}
   w.origin=origin
  }
  used[name]=t
  return select(w,name==='Reckless Charge'?2:0)
 }
 return clock.warning=null
}

// The first pulse is the cast. Following pulses use the stored footprint.
export function waveWarning(clock,t){
 const wave=clock.wave
 if(!wave)return null
 const i=t-wave.start
 if(i>=wave.rows.length){delete clock.wave;return null}
 const w=wave.rows[i]
 return i>0&&w?.cells.length?{...w,due:t,damage:wave.damage,continuation:true}:null
}

// Cardinal unit translations of the entire footprint. The validator belongs to
// the caller, which knows the floor, party cells, and other actors.
export function approachStep(at,distance,canOccupy){
 const queue=[[at,null]],seen=new Set([String(at)]),start=distance(at)
 let best=null,closest=start
 for(const [cell,first] of queue){
  const d=distance(cell)
  if(d<closest){closest=d;best=first}
  if(d<=1)return best
  const next=[[1,0],[-1,0],[0,1],[0,-1]].map(v=>add(cell,v)).sort((a,b)=>distance(a)-distance(b))
  for(const p of next){
   const key=String(p)
   if(seen.has(key))continue
   seen.add(key)
   if(canOccupy(p))queue.push([p,first||p])
  }
 }
 return best
}

export function chargePath(at,forward,steps,canOccupy){
 const path=[]
 for(let i=1;i<=steps;i++){
  const p=add(at,forward,i)
  if(!canOccupy(p))break
  path.push(p)
 }
 return path
}
