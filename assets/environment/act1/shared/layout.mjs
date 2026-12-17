import {labyrinth} from './maze.mjs'
// Half extents in tiles, including the actual crossing tiles, not scenery.
// The road keeps its shallower camera; the other four keep the core camera.
const dimensions={king:[41,17],pine:[43,19],keep:[29,29],dig:[43,19],marsh:[32,32]}
export const dungeonBounds=id=>dimensions[id]||null
const key=(x,z)=>x+','+z
export function seededRoll(seed,salt){
 let n=(Math.imul(seed,1664525)+salt)>>>0
 return count=>((n=(Math.imul(n,1664525)+1013904223)>>>0)>>>8)%count
}
function connected(cells,start){
 const seen=new Set([key(...start)])
 for(const k of seen){
  const [x,z]=k.split(',').map(Number)
  for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const next=key(x+dx,z+dz)
   if(cells.has(next))seen.add(next)
  }
 }
 return seen
}
export function buildDungeon(seed,id,northOpen=false){
 const [w,d]=dungeonBounds(id),cells=new Set(),roll=seededRoll(seed,id.charCodeAt(0)*293+id.length*641)
 const exits=[[-w,0],[w,0],...(id==='dig'?[[0,-d]]:[])]
 const centers=[],caches=[]
 function carve(x,z,rx,rz=rx,round=false){
  for(let a=x-rx;a<=x+rx;a++)for(let b=z-rz;b<=z+rz;b++){
   if(Math.abs(a)>w||Math.abs(b)>d||Math.abs(a)>w-2&&Math.abs(b)>1)continue
   if(id==='dig'&&b<=-d+2&&(!northOpen||Math.abs(a)>1))continue
   if(!round||((a-x)/(rx+.45))**2+((b-z)/(rz+.45))**2<=1)cells.add(key(a,b))
  }
 }
 function link(knots,r){
  for(let i=1;i<knots.length;i++){
   const [a,b]=knots[i-1],[x,z]=knots[i],length=Math.max(Math.abs(x-a),Math.abs(z-b),1)
   let px=a,pz=b
   for(let j=0;j<=length;j++){
    const ax=Math.round(a+(x-a)*j/length),az=Math.round(b+(z-b)*j/length)
    if(ax!==px&&az!==pz)carve(ax,pz,r)
    carve(ax,az,r);px=ax;pz=az
   }
  }
 }
 if(id==='keep'||id==='marsh'){
  return {cells,exits,w,d,...labyrinth({roll,carve,link,id,w,exits})}
 }
 const span=id==='king'?19:20
 const side=roll(2)?1:-1
 const knots=[[-w,0],[-w+5,0],[-span,side*(3+roll(4))],[0,-2+roll(5)],[span,-side*(3+roll(4))],[w-5,0],[w,0]]
 link(knots,2)
 // Five playable spaces, including the two empty approach clearings.
 for(const side of [-1,1])carve(side*(w-9),0,6,5,true)
 for(let i=2;i<=4;i++){
  const [x,z]=knots[i]
  carve(x,z,6+roll(2),5+roll(2),true)
  centers.push([x,z])
 }
 // Two alternate branches between galleries, with a broad turn-around halfway.
 for(let i=0;i<2;i++){
  const [a,b]=centers[i],[x,z]=centers[i+1],sign=i===0?-side:side
  const u=Math.round((a+x)*.5),v=sign*(10+roll(4))
  link([[a,b],[a+2,v-2*sign],[u,v],[x-2,v-2*sign],[x,z]],1)
  carve(u,v,5,4,true)
  caches.push([u,v])
 }
 if(id==='dig'){
  // Index 0 is still the eastern ore camp; preserve existing clear bits and rewards.
  centers.reverse()
  link([centers[1],[0,-7],[0,-d+3]],1)
  if(northOpen)for(let z=-d;z<=-d+3;z++)carve(0,z,1)
 }
 return {cells,centers,caches,exits,w,d}
}
export function generate(seed,id){
 return buildDungeon(seed,id).cells
}
