const k=(x,z)=>x+','+z
export const cardinals=[[1,0],[0,1],[-1,0],[0,-1]]
const plus=([x,z],[dx,dz])=>[x+dx,z+dz]
const near=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))
export const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]

// Tile-centre supercover. At a diagonal join, either blocking face occludes;
// this matches the dungeon's no-corner-cutting rule.
export function lineOfSight(from,to,floor){
 let [x,z]=from
 const [u,v]=to,dx=Math.abs(u-x),dz=Math.abs(v-z)
 const sx=Math.sign(u-x),sz=Math.sign(v-z)
 let ix=0,iz=0
 while(ix<dx||iz<dz){
  const nx=(1+2*ix)*dz,nz=(1+2*iz)*dx
  if(nx===nz){
   if(!floor(x+sx,z)||!floor(x,z+sz))return false
   x+=sx;z+=sz;ix++;iz++
  }else if(nx<nz){x+=sx;ix++}
  else {z+=sz;iz++}
  if((x!==u||z!==v)&&!floor(x,z))return false
 }
 return true
}
export function cornerPosts(dungeon,preferred,exclude=[]){
 const {cells,exits,w,d}=dungeon
 const floor=(x,z)=>cells.has(k(x,z))
 const candidates=[]
 for(const id of cells){
  const den=id.split(',').map(Number)
  if(exits.some(e=>near(e,den)<7)||exclude.some(e=>near(e,den)<4))continue
  for(const dir of cardinals){
   const warned=plus(den,dir)
   if(!floor(...warned)||exclude.some(e=>near(e,warned)<4))continue
   for(const side of [[-dir[1],dir[0]],[dir[1],-dir[0]]]){
    const trigger=plus(warned,side),wall=plus(den,side),behind=plus(trigger,side)
    if(!floor(...trigger)||floor(...wall)||lineOfSight(trigger,den,floor))continue
    // The approach is reachable and the player has a retreat other than the hit tile.
    const safe=cardinals.map(v=>plus(trigger,v)).filter(t=>!same(t,warned)&&floor(...t))
    if(!safe.length||exclude.some(e=>near(e,trigger)<4))continue
    if(exits.some(e=>near(e,trigger)<7)||Math.abs(trigger[0])>w||Math.abs(trigger[1])>d)continue
    candidates.push({den,warned,trigger,wall,dir,retreat:safe.find(t=>same(t,behind))||safe[0]})
   }
  }
 }
 return candidates.sort((a,b)=>near(a.den,preferred)-near(b.den,preferred))
}
export function isAmbush(at,post,floor){
 return same(at,post.trigger)&&!lineOfSight(at,post.den,floor)
}

// One tile of guaranteed reaction space, and further vision only where a
// lantern can actually light the tile and sight isn't cut by the intervening wall.
export function darkVisible(at,observer,lights,floor){
 if(!lineOfSight(observer,at,floor))return false
 if(near(at,observer)<=1)return true
 if(near(at,observer)>12)return false
 for(const {at:p,range} of lights){
  if(Math.hypot(at[0]-p[0],at[1]-p[1])<=range&&lineOfSight(p,at,floor))return true
 }
 return false
}
