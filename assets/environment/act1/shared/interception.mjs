import * as T from '../../../../village/three.module.min.js'

const clamp=x=>Math.min(1,Math.max(0,x))
const step=(t,a,b)=>clamp((t-a)/(b-a))
const soft=x=>x*x*(3-2*x)
const mix=(a,b,k)=>a+(b-a)*k
// PMD atlas rows: south, south-east, east, north-east, north, north-west, west, south-west.
const north=4,ne=3,nw=5,sw=7
export const watchBeat={pursuit:.62,leap:1.24,clash:1.57,fall:2.17,recover:3.44,end:3.92}
const {pursuit,leap,clash,fall,recover,end}=watchBeat
export function watchPose(t,x=-48,z=-48){
 const a=soft(step(t,pursuit,clash)),back=soft(step(t,fall,fall+.37))
 const b=step(t,leap,clash),retreat=soft(step(t,2.01,2.95))
 const p=soft(step(t,.06,1.04)),p2=soft(step(t,.16,1.22))
 const aClip=t<pursuit?'Charge':t<clash-.19?'Walk':t<clash+.19?'Attack':t<clash+.38||t>=fall&&t<fall+.23?'Hurt':'Idle'
 const bClip=t<leap?'Idle':t<clash-.055?'LeapForth':t<clash+.42?'Strike':t<2.01?'Charge':'Walk'
 return {
  guard:[mix(x,-24,a)+8*back,mix(z,-84,a)+15*back,aClip,t<pursuit?ne:t<clash-.19?north:t<fall?ne:north,
    aClip==='Hurt'?step(t,t>=fall?fall:clash+.18,t>=fall?fall+.2:clash+.38):aClip==='Attack'?step(t,clash-.19,clash+.19):t],
  captain:[mix(52,3,b)-5*retreat,mix(-117,-92,b)-52*retreat,bClip,t<2.01?sw:north,
    bClip==='LeapForth'?b:bClip==='Strike'?step(t,clash-.055,clash+.42):t],
  pawn1:[mix(-48,-17,p),mix(-100,-144,p),'Walk',ne,t],
  pawn2:[mix(5,-7,p2),mix(-104,-150,p2),'Walk',nw,t],
  hideCaptain:t<leap||t>=2.90,hidePawn1:t>=1.02,hidePawn2:t>=1.18,
  stage:t<leap?'pursuit':t<clash?'intercept':t<fall?'clash':t<recover?'collapse':'recover'
 }
}
const loadClips=(name,keys)=>{
 const art=parent.combatArt
 return Promise.all(keys.map(async action=>{
  const c=art?.request(name,action)
  if(!c||!await c.ready)return [action,null]
  const map=new T.Texture(c.im)
  map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter
  map.generateMipmaps=false
  const rows=c.im.naturalHeight/c.h
  map.repeat.set(c.w/c.im.naturalWidth,1/rows)
  map.needsUpdate=true
  return [action,{...c,rows,map}]
 })).then(Object.fromEntries)
}
const pinned=(name,clips,scale,foot)=>({node:new T.Sprite(new T.SpriteMaterial({alphaTest:.34,color:0xffeace})),clips,scale,foot,name})
function frame(actor,[x,z,action,row,progress]){
 const c=actor.clips[action]||actor.clips.Idle
 if(!c)return
 const loop=action==='Idle'||action==='Walk'||action==='Charge'
 const span=action==='Idle'?1.05:.56
 const k=loop?progress%span/span:clamp(progress)
 c.map.offset.set(parent.combatArt.frame(c.ticks,k)*c.map.repeat.x,1-((c.rows===1?0:row)+1)*c.map.repeat.y)
 actor.node.position.set(x,2,z)
 actor.node.center.set(.5,.5+actor.foot/c.h)
 actor.node.scale.set(c.w*actor.scale,c.h*actor.scale,1)
 actor.node.material.map=c.map
}

export async function stageInterception({scene,camera,guard,reviewFrame,onCleanup,alive,sound,reduced}){
 if(!guard)return null
 const libraries=await Promise.all([
  loadClips('Aegislash',['Idle','Walk','Attack','Hurt','Charge']),
  loadClips('Bisharp',['Idle','Walk','LeapForth','Strike','Charge']),
  loadClips('Pawniard',['Idle','Walk'])
 ])
 const disposeClips=()=>{for(const bank of libraries)for(const c of Object.values(bank))c?.map.dispose()}
 if(!alive()||libraries.some(bank=>!bank.Idle)){disposeClips();return null}
 const [aeg,bish,pawn]=libraries
 const a=pinned('Aegislash',aeg,1.18,-5),b=pinned('Bisharp',bish,1.44,-5)
 const p=pinned('Pawniard',pawn,1.12,-4),q=pinned('Pawniard',{...pawn},1.12,-4)
 // Pawniard have independent facing and must not share mutable atlas offsets.
 const owned=[]
 for(const key of Object.keys(pawn)){
  if(!pawn[key])continue
  const map=pawn[key].map.clone()
  map.needsUpdate=true;q.clips[key]={...pawn[key],map};owned.push(map)
 }
 const group=new T.Group(),cameraCut=camera.clone(),cameraAim=new T.Vector3()
 scene.add(group)
 const showGuard=guard.visible,stageBefore=document.body.dataset.cut
 const rig=scene.userData.daylight,settings=rig?{subject:rig.subject,protected:rig.protected,combat:rig.combat,rays:rig.rays}:null
 if(rig){rig.subject=a.node;rig.protected=[b.node,p.node,q.node];rig.combat=true;rig.rays*=.38}
 guard.visible=false
 const stageActors=[a,b,p,q].map(actor=>{
  actor.node.renderOrder=10;actor.node.name='Last Watch • '+actor.name;group.add(actor.node)
  return actor.node
 })
 const castBase=scene.userData.castSpriteFrame
 if(castBase)scene.userData.castSpriteFrame=view=>castBase(view,stageActors)
 const chipGeo=new T.BoxGeometry(1.0,1.5,1),sparkMat=new T.MeshBasicMaterial({color:0xffde8d,transparent:true,depthWrite:false}),chipMat=new T.MeshStandardMaterial({color:0x857969,roughness:.96})
 const chips=Array.from({length:18},(_,i)=>{
  const isSpark=i<8,node=new T.Mesh(chipGeo,isSpark?sparkMat:chipMat)
  node.scale.setScalar(isSpark?1.25:1.7+i%4)
  group.add(node)
  return {node,isSpark,i}
 })
 let usedClash=false,usedFall=false
 onCleanup(()=>{
  guard.visible=showGuard;group.removeFromParent()
  if(castBase)scene.userData.castSpriteFrame=castBase
  if(rig)Object.assign(rig,settings)
  if(stageBefore===undefined)delete document.body.dataset.cut
  else document.body.dataset.cut=stageBefore
  disposeClips()
  for(const m of owned)m.dispose()
  for(const actor of [a,b,p,q])actor.node.material.dispose()
  chipGeo.dispose();sparkMat.dispose();chipMat.dispose()
 })
 function draw(t){
  const c=watchPose(t,guard.position.x,guard.position.z)
  frame(a,c.guard);frame(b,c.captain);frame(p,c.pawn1);frame(q,c.pawn2)
  b.node.visible=!c.hideCaptain;p.node.visible=!c.hidePawn1;q.node.visible=!c.hidePawn2
  if(t>=clash&&!usedClash){usedClash=true;sound?.('blocked')}
  if(t>=fall&&!usedFall){usedFall=true;sound?.('break')}
  for(const {node,i,isSpark} of chips){
   const age=t-(isSpark?clash:fall+(i%4)*.04),rad=i*2.39996
   node.visible=age>=0&&age<(isSpark?.37:1.3)
   if(!node.visible)continue
   const spread=isSpark?(18+i%3*8)*age:2+i%7+age*(7+i%3),v=age*(isSpark?18:3)
   const y=isSpark?23+v-85*age*age:Math.max(1,52-i%4*6-122*age*age)
   const x=isSpark?-14:-20,z=isSpark?-90:-88
   node.position.set(x+Math.cos(rad)*spread,y,z+Math.sin(rad)*spread*.79)
   node.rotation.set(i+age*5,i*.7,age*4)
  }
  sparkMat.opacity=1-step(t,clash,clash+.37)
  const move=reduced?0:soft(step(t,0,leap))
  const shake=reduced?0:Math.sin((t-fall)*59)*2.4*(1-step(t,fall,fall+.28))*(t>=fall)
  const distance=reduced?309:mix(330,285,move)
  cameraAim.set(-12,8,mix(-88,-95,move))
  cameraCut.position.setFromSphericalCoords(distance,Math.PI/2-1.14,0).add(cameraAim)
  cameraCut.position.x+=shake;cameraCut.lookAt(cameraAim)
  document.body.dataset.cut='lastWatch-'+c.stage
  reviewFrame(scene,cameraCut,distance)
 }
 return {draw,duration:end}
}
