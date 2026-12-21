import * as T from '../../../../village/three.module.min.js'

// Textures have actor-local UVs but share immutable, decoded source images.
export function combatStage(draw){
 const art=parent.combatArt, textures=new WeakMap()
 const row=d=>(Math.round(Math.atan2(d[0],d[1])*4/Math.PI)+8)%8
 const next=()=>new Promise(r=>requestAnimationFrame(r))
 const low=matchMedia('(prefers-reduced-motion: reduce)').matches
 const lerp=(a,b,t)=>a.map((u,i)=>u+(b[i]-u)*t)
 function snapshot(actor){
  const map=actor.material.map,scale=actor.scale.clone(),center=actor.center?.clone()
  const w=map.image.width*map.repeat.x,h=map.image.height*map.repeat.y
  const pixel=scale.x/w,foot=center?(center.y-.5)*h:0
  if(!textures.has(actor))textures.set(actor,new Map())
  const maps=textures.get(actor)
  return {
   set(c,d,t){
    if(!maps.has(c.url)){
     const tex=new T.Texture(c.im)
     tex.colorSpace=T.SRGBColorSpace;tex.magFilter=tex.minFilter=T.NearestFilter
     tex.generateMipmaps=false;tex.needsUpdate=true
     tex.repeat.set(c.w/c.im.naturalWidth,c.h/c.im.naturalHeight)
     maps.set(c.url,tex)
    }
    const tex=maps.get(c.url),col=art.frame(c.ticks,t),r=tex.repeat.y===1?0:row(d)
    tex.offset.set(col*tex.repeat.x,1-(r+1)*tex.repeat.y)
    actor.material.map=tex
    if(center){actor.scale.set(c.w*pixel,c.h*pixel,1);actor.center.set(.5,.5+foot/c.h)}
    else actor.scale.set(c.w/80,c.h/96,1)
    actor.userData.combatCel=[c.key,c.resolved,r,col]
   },
   restore(){
    actor.material.map=map;actor.scale.copy(scale)
    if(center)actor.center.copy(center)
    delete actor.userData.combatCel
   }
  }
 }
 async function clip(name,key){
  const c=art.request(name,key)
  return c&&await c.ready?c:null
 }
 async function animate(ms,paint,overlay,real=false){
  let time=0,last=performance.now()
  for(;;){
   const k=Math.min(1,time/ms)
   paint(k);draw();overlay()
   if(k===1){await next();break}
   const now=await next()
   time+=real?Math.max(0,now-last):Math.min(ms*(ms===670?.30:.48),Math.max(0,now-last));last=now
  }
 }
 async function perform(jobs,overlay){
  const tracks=await Promise.all(jobs.map(async j=>{
   if(j.assets)await j.assets
   const keys=j.actions.flatMap(a=>art.moves(j.name,a))
   const clips=(await Promise.all(keys.map(k=>clip(j.name,k)))).filter(Boolean)
   return {...j,clips,slot:snapshot(j.actor),tint:j.actor.material.color.clone(),alpha:j.actor.material.opacity,transparent:j.actor.material.transparent,cutoff:j.actor.material.alphaTest,rotation:j.actor.material.rotation,position:j.actor.position.clone(),shadow:j.actor.userData.noCastShadow}
  }))
  const fading=tracks.filter(j=>j.enemyKO&&!j.storyExit)
  const straight=tracks.filter(j=>!fading.includes(j))
  try{
   for(const j of fading){
    j.actor.visible=true;j.actor.material.transparent=true
   }
   if(fading.length){
    await animate(2000,k=>{
     const age=k*2000
     for(const j of fading){
      const faint=j.clips.find(c=>c.key==='Faint'),hurt=j.clips.find(c=>c.key==='Hurt'),m=j.actor.material
      const artCel=age>=175?(faint||hurt):hurt||faint
      if(artCel){
       const t=artCel===faint?Math.max(0,age-175)/art.duration('Faint'):age/art.duration('Hurt')
       j.slot.set(artCel,j.dir,Math.min(.999,t))
      }
      const state=art.faintPose(age,!!faint)
      m.opacity=j.alpha*state.opacity
      m.alphaTest=Math.max(.0001,j.cutoff*state.opacity)
      m.rotation=j.rotation+(low?0:state.turn)*(j.dir[0]<0?-1:1)
      j.actor.position.y=j.position.y-(low?0:state.sink)
      j.actor.userData.noCastShadow=!!j.shadow||state.opacity<.45
     }
    },overlay,true)
   }
   for(let i=0;straight.some(j=>j.clips[i]);i++){
    const current=straight.filter(j=>j.clips[i])
    await animate(Math.max(...current.map(j=>art.duration(j.clips[i].key))),k=>{
     for(const j of current)j.phase?.(i,k)
     for(const j of current){if(j.sneak){
       const m=j.actor.material,vanish=i===0?k:Math.max(0,(k-.7)/.3)
       if(i)j.actor.userData.sneakTile=j.sneak
       m.color.copy(j.tint).lerp(new T.Color(0x25123f),i?Math.max(vanish,1-k*3):Math.min(1,k*2))
       m.opacity=j.alpha*(1-.88*vanish)
      }
      j.slot.set(j.clips[i],j.dir,k);if(i===j.clips.length-1)j.effect?.(k)}
    },overlay)
   }
  }finally{
   for(const j of tracks){
    if(j.sneak){
     delete j.actor.userData.sneakTile
     j.actor.material.color.copy(j.tint);j.actor.material.opacity=j.alpha
    }
    if(fading.includes(j)){
     const m=j.actor.material
     m.opacity=j.alpha;m.rotation=j.rotation;m.transparent=j.transparent;m.alphaTest=j.cutoff
     j.actor.position.copy(j.position)
     if(j.shadow===undefined)delete j.actor.userData.noCastShadow
     else j.actor.userData.noCastShadow=j.shadow
    }
    j.slot.restore()
    if(j.dead)j.actor.visible=false
   }
  }
 }
 function place(g,at){
  g.actor.position.set(at[0]*24,2,at[1]*24)
  shadows.get(g.actor.name)?.position.set(at[0]*24,.6,at[1]*24)
 }
 async function travel(actor,name,start,path,dir,action,overlay){
  if(!path.length)return
  const base=actor.position.clone(),slot=snapshot(actor)
  const movement=await clip(name,action)||await clip(name,'Walk')
  const at=path.at(-1)
  const place=(x,z)=>{
   actor.position.set(base.x+(x-start[0])*24,base.y,base.z+(z-start[1])*24)
  }
  try{
   await animate(path.length*(action==='Walk'?240:100),t=>{
    if(movement)slot.set(movement,dir,t)
    place(...lerp(start,at,t))
   },overlay)
  }finally{
   slot.restore()
   place(...at)
   const map=actor.material.map
   if(map.repeat.y<1)map.offset.y=1-(row(dir)+1)*map.repeat.y
  }
 }
 async function crosscut(items,overlay,hit,trail){
  const [leap,charge,strike]=await Promise.all(['LeapForth','Charge','Strike'].map(k=>clip('Pawniard',k)))
  const live=items.filter(i=>i.guard.hp)
  for(const item of live)item.slot=snapshot(item.guard.actor)
  async function jump(list,back){
   await animate(low?205:275,t=>{
    for(const {guard,lane,end,slot} of list){
     const [a,b]=back?[lane.cells.at(-1),end]:[guard.at,lane.cells[0]]
     const d=b.map((n,i)=>n-a[i])
     if(leap)slot.set(leap,d.some(Boolean)?d:lane.dir,t)
     place(guard,lerp(a,b,t))
    }
   },overlay)
  }
  try{
   await jump(live,false)
   await animate(315,t=>{
    for(const {slot,lane} of live)if(charge)slot.set(charge,lane.dir,t)
   },overlay)
   // Each pair owns its complete dash and callbacks. Later guards stay charged.
   for(let i=0;i<live.length;i+=2){
    const pair=live.slice(i,i+2).filter(item=>item.guard.hp)
    let scored=false
    await animate(390,t=>{
     for(const {guard,lane,slot} of pair){
      if(strike)slot.set(strike,lane.dir,t)
      place(guard,lerp(lane.cells[0],lane.cells.at(-1),t))
     }
     trail?.(pair,t)
     if(t>=.6&&!scored){scored=true;hit(pair)}
    },overlay)
    trail?.([],1)
    for(const {slot} of pair)slot.restore()
   }
   const returns=live.filter(({lane,end})=>String(lane.cells.at(-1))!==String(end))
   if(returns.length)await jump(returns,true)
  }finally{
   for(const {slot,guard,end} of live){
    slot.restore();guard.at=end;place(guard,end)
    guard.actor.userData.facePost(end)
   }
  }
 }
 return {perform,crosscut,travel}
}
