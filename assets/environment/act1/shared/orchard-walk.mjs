const dirs=[[0,1],[1,0],[0,-1],[-1,0]]
const key=at=>at.join(',')
const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])
export function orchardPath(start,end,open){
 const target=key(end),origin=key(start),todo=[start],seen=new Map([[origin,null]])
 for(const cell of todo){
  if(key(cell)===target){
   const steps=[]
   for(let id=target;id!==null;id=seen.get(id))steps.push(id.split(',').map(Number))
   return steps.reverse()
  }
  for(const v of dirs){
   const next=[cell[0]+v[0],cell[1]+v[1]],id=key(next)
   if(seen.has(id)||!open(...next))continue
   seen.set(id,key(cell));todo.push(next)
  }
 }
 return []
}
const face=(a,b)=>(Math.round(Math.atan2(b[0]-a[0],b[1]-a[1])*4/Math.PI)+8)%8
export function orchardWalkPose(path,ms,step=136){
 const end=path.length-1
 const k=Math.max(0,ms)/step,j=Math.min(end,Math.floor(k))
 const from=path[j],to=path[Math.min(j+1,end)]
 return {from,to,progress:j<end?k-j:1,walking:ms>=0&&j<end,row:face(j<end?from:path[Math.max(0,j-1)],to)}
}
export function orchardWalk({foot,kind,actors,occupied,party,walkable,townSpot,settle,camera,draw,done}){
 const jobs=[],reserved=new Set(party.map(key))
 const crowd=kind==='orchardDisperse'
 const lead=party[0]??[0,0]
 const members=crowd?[...actors]:[['Sewaddle',actors.get('Sewaddle')]].filter(([,a])=>a)
 const atOf=a=>a.userData.resident?.tile||[Math.round(a.position.x/24),Math.round(a.position.z/24)]
 const taken=new Set([...occupied].filter(([,actor])=>!members.some(([,a])=>a===actor)).map(([at])=>at))
 const open=(x,z)=>walkable(x,z)&&!reserved.has(key([x,z]))&&!taken.has(key([x,z]))
 const settler=actors.get('Tsareena')
 let target=settler?atOf(settler):lead
 const pool=[]
 if(!crowd)for(let z=-27;z<=27;z++)for(let x=-27;x<=27;x++)if(open(x,z))pool.push([x,z])
 let duration=0
 for(const [name,a] of members){
  let from=atOf(a),to
  if(crowd)to=townSpot(name,open)
  else{
   const offsets=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1]]
   const options=offsets.map(([x,z])=>[target[0]+x,target[1]+z]).filter(p=>open(...p)).sort((u,v)=>dist(u,target)-dist(v,target)||dist(u,lead)-dist(v,lead))
   if(!options.length)continue
   to=options[0]
   const starts=pool.filter(p=>camera(p)&&dist(p,to)>=6).sort((u,v)=>(dist(u,from)+dist(u,to)*.3)-(dist(v,from)+dist(v,to)*.3))
   if(starts.length){
    const start=starts.find(p=>orchardPath(p,to,open).length>0)
    if(start)from=start
   }
  }
  if(!to)continue
  const route=orchardPath(from,to,open)
  if(!route.length&&crowd)continue
  const step=crowd?111:126
  const delay=crowd?jobs.length*102:0
  const path=route.length?route:[to]
  duration=Math.max(duration,delay+(path.length-1)*step)
  jobs.push({a,path,delay,step,name,to})
  taken.add(key(to))
 }
 let frame,started,closed=false,lastFoot=-1
 function commit(callDone){
  if(closed)return
  closed=true;cancelAnimationFrame(frame)
  for(const {a} of jobs)for(const [p,obj] of occupied)if(obj===a)occupied.delete(p)
  for(const {a,path,step,name,to} of jobs){
   a.visible=true
   const m=a.userData.resident
   if(m){
    m.tile=[...to];m.walk=-Infinity;m.talk=null;delete m.pausedAt
    m.dir=crowd?orchardWalkPose(path,Infinity,step).row:face(to,lead)
    a.advanceResident?.(performance.now())
   }
   a.position.set(to[0]*24,2,to[1]*24)
   occupied.set(key(to),a)
  }
  if(crowd)settle()
  draw('')
  if(callDone)done()
 }
 // Place offscreen before the first cinematic frame, never over the player.
 for(const {a,path} of jobs){
  const [x,z]=path[0]
  a.position.set(x*24,2,z*24)
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function tick(now){
  started??=now
  const elapsed=now-started
  const pace=reduced?.74:1
  if(elapsed>=duration*pace+180)return commit(true)
  for(const {a,path,step,delay} of jobs){
   const snap=orchardWalkPose(path,elapsed/pace-delay,step),{from,to,progress,walking,row}=snap
   if(walking&&Math.floor(elapsed/280)!==lastFoot){lastFoot=Math.floor(elapsed/280);foot?.()}
   const m=a.userData.resident
   if(m){
    const time=m.now()
    Object.assign(m,{dir:row,talk:null,tile:walking?to:from,dx:to[0]-from[0],dz:to[1]-from[1],walk:walking?time-progress*480:-Infinity})
    delete m.pausedAt
    a.advanceResident?.(time)
   }
   a.position.set((from[0]+(to[0]-from[0])*progress)*24,2,(from[1]+(to[1]-from[1])*progress)*24)
  }
  draw(crowd?'orchard-disperse':'sewaddle-approach')
  frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
 return {skip:()=>commit(true),cancel:()=>commit(false)}
}
