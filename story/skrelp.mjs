const distance=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))
const adjacent=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
export const skrelpRange=3
export const skrelpMovesOn=(turn,joined=0)=>turn>joined&&(turn-joined)%2===0
export const skrelpInRange=(from,to,clear)=>distance(from,to)<=skrelpRange&&clear(from,to)
export function skrelpChoice(at,targets,{clear,enter,canStep=false}){
 const ordered=[...targets].sort((a,b)=>distance(at,a)-distance(at,b))
 const target=ordered[0]
 if(!target)return {}
 const gap=p=>Math.min(...ordered.map(t=>distance(p,t)))
 const able=p=>ordered.some(t=>skrelpInRange(p,t,clear))
 const gapNow=gap(at)
 const moves=p=>adjacent.map(([x,z])=>[p[0]+x,p[1]+z]).filter(q=>enter(p,q))
 if(canStep){
  const options=moves(at)
  if(gapNow<skrelpRange){
   const retreat=options.filter(p=>gap(p)>gapNow)
    .sort((a,b)=>Number(able(b))-Number(able(a))||gap(b)-gap(a))
   if(retreat.length)return {step:retreat[0]}
  }
  if(!able(at)){
   // Take the first step of a short route to firing range rather than
   // repeatedly choosing a blocked tile on the other side of a railing.
   const seen=new Set([String(at)]),todo=options.map(p=>[p,p,1])
   for(const [p] of todo)seen.add(String(p))
   for(const [p,first,n] of todo){
    if(able(p)&&gap(p)>=2)return {step:first}
    if(n===5)continue
    for(const q of moves(p))if(!seen.has(String(q))){
     seen.add(String(q));todo.push([q,first,n+1])
    }
   }
   const approach=options.filter(p=>distance(p,target)<distance(at,target))
    .sort((a,b)=>distance(a,target)-distance(b,target))
   if(approach.length)return {step:approach[0]}
  }
 }
 const shot=ordered.find(t=>skrelpInRange(at,t,clear))
 return shot?{shot:[...shot]}:{}
}
export const skrelpReinforcements=(hp,max,arrived)=>!arrived&&hp>0&&hp*2<=max
export function skrelpEntrances(open){
 const choices=[]
 for(const side of [-1,1]){
  const lanes=[-2,2,-1,1,0,3,4,-3,-4,5,-5,6,-6,7,-7,8,-8]
  outer:for(const x of [12,11,10,9,8,7]){
   for(const z of lanes){
    const at=[side*x,z],inside=[side*(x-1),z]
    if(!open(at)||!open(inside))continue
    choices.push({at,inside,dir:[-side,0]});break outer
   }
  }
 }
 return choices
}
