import * as T from '../../../../village/three.module.min.js'
import {hammerGlow} from '../../../../village/hammer-glow.mjs'
import {lightMap} from '../../../../village/act-light.mjs'
import {environmentSpriteShadows} from './sprite-shadows.mjs'
import {stageInterception} from './interception.mjs'
import {renderer,reviewFrame} from '../../../../village/scene.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,k)=>a+(b-a)*clamp(k)
function slab(parent,x,y,z,w,h,d,color){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);parent.add(m);return m
}
// Hand-pixelled horizontal wheel, flukes, trailing kelp and raised recovery poses.
function grounded(pose){
 const c=document.createElement('canvas');c.width=48;c.height=96
 const g=c.getContext('2d')
 const line=(x,y,u,v,color,w=1)=>{
  const n=Math.max(1,Math.abs(x-u),Math.abs(y-v))
  g.fillStyle=color
  for(let i=0;i<=n;i++)g.fillRect(Math.round(x+(u-x)*i/n)-Math.floor(w/2),Math.round(y+(v-y)*i/n)-Math.floor(w/2),w,w)
 }
 const ink='#181d33',metal='#536681',weed='#3c8566',gold='#ecba5e'
 const X=13+pose*5,Y=40-pose*9,r=5+pose*3
 for(let i=0;i<6;i++){
  line(X,Y,6+i*7,45-i%3,ink,4);line(X,Y,6+i*7,45-i%3,weed,2)
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  line(X,Y,X+Math.round(Math.cos(a)*13),Y+Math.round(Math.sin(a)*(r+2)),ink,3)
 }
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32,x=X+Math.round(Math.cos(a)*10),y=Y+Math.round(Math.sin(a)*r)
  line(x,y,x,y,ink,4)
 }
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32,x=X+Math.round(Math.cos(a)*10),y=Y+Math.round(Math.sin(a)*r)
  line(x,y,x,y,i%8===0?gold:'#a77940',2)
 }
 line(X-3,Y,X+3,Y,ink,5);line(X-2,Y,X+2,Y,gold,pose?3:1)
 if(pose)line(X,Y-1,X,Y+1,ink)
 for(const [col,w] of [[ink,5],[metal,3],['#a4b2bc',1]]){
  line(X+5,Y+4,37,41,col,w);line(32,33,37,41,col,w);line(37,41,44,37,col,w)
  line(27,35-pose*3,25,45,col,w)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.NearestFilter
 return t
}
export function makeFinale({scene,camera,player,walk,water,boss,actors,render,squares,distance}){
 let frame=0,token=0,cleanup=null
 const stop=()=>{token++;cancelAnimationFrame(frame);const clear=cleanup;cleanup=null;clear?.()}
 async function run(kind,models,done,sound){
  stop()
  const own=token
  squares.clear()
  const animate=(draw)=>{
   let time=0,last=performance.now()
   function tick(now){
    if(own!==token)return
    time+=Math.min(.16,(now-last)/1000);last=now
    if(draw(time)!==false)frame=requestAnimationFrame(tick)
   }
   tick(last)
  }
  if(kind==='interception'){
   const stage=await stageInterception({scene,camera,guard:actors.get('Aegislash'),reviewFrame,sound,
    alive:()=>own===token,onCleanup:fn=>cleanup=fn,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches})
   if(own!==token)return
   if(!stage){done();return}
   animate(t=>{
    if(t>=stage.duration){stop();render();done();return false}
    try{stage.draw(t)}catch(error){console.error('Last Watch cutscene',error);stop();render();done();return false}
   })
   return
  }
  if(kind==='river'){
   const atlas=await new T.TextureLoader().loadAsync('assets/Dhelmise/sprite/Walk-Anim.png')
   if(own!==token)return
   atlas.colorSpace=T.SRGBColorSpace;atlas.magFilter=atlas.minFilter=T.NearestFilter
   atlas.repeat.set(1/8,1/8)
   const cels=[0,1,2].map(grounded)
   boss.visible=true
   const pool=new T.Group()
   scene.add(pool)
   const foam=Array.from({length:50},(_,i)=>slab(pool,0,1,0,2+i%5,1,2,0xb1ebdc))
   const a=boss.position.clone()
   let flowing=false
   animate(t=>{
    const k=clamp((t-3)/3.2),sink=clamp((t-6.2)/1.2)
    const cel=t<.24?2:t<.46?1:t<1.9?0:t<2.25?1:t<2.6?2:-1
    boss.material.map=cel<0?atlas:cels[cel]
    const row=t<2.75?0:t<2.9?1:2
    atlas.offset.set(Math.floor(t*7)%8/8,(7-row)/8)
    boss.position.set(mix(a.x,-337,k),2-sink*83,mix(a.z,-38,k))
    boss.visible=sink<1
    const flow=t>7.4
    if(flow)water.map.offset.x-=.009
    foam.forEach((m,i)=>{
     const angle=i*2.4,r=5+((t*26+i*3)%40)
     m.visible=k>.91
     m.position.set(-337+Math.cos(angle)*r,1+(!flow?Math.max(0,Math.sin((t-6.2)*3))*i%13:0),-38+Math.sin(angle)*r*.6)
     if(flow&&i>12)m.position.set(-314-i%6*9,1,(i*31+t*55)%350-175)
    })
    const focus=new T.Vector3(-165*k,0,-45)
    camera.position.setFromSphericalCoords(distance,Math.PI/2-1.26,0).add(focus)
    camera.lookAt(focus)
    boss.userData.noCastShadow=sink>0
    scene.userData.hammerGlow?.update(player)
    reviewFrame(scene,camera,distance)
    document.body.dataset.cut=flow?'flowing':sink?'sink':k?'retreat':cel===0?'collapsed':'recover'
    if(flow&&!flowing){flowing=true;done()}
   })
   return
  }
  const river=new T.Scene(),boat=new T.Group()
  river.background=new T.Color(0x83b8be)
  river.fog=new T.FogExp2(0xb9d9c1,.00093)
  river.add(boat,new T.HemisphereLight(0xfff4d4,0x606984,1.7))
  const sun=new T.DirectionalLight(0xffdc9d,2);sun.position.set(-160,210,80);river.add(sun)
  const rig=lightMap(river,'ferry',sun,river.children.find(o=>o.isHemisphereLight))
  rig.quality=scene.userData.daylight.quality
  const boatHammer=hammerGlow(river,'ferry')
  sun.castShadow=true;river.add(sun.target)
  Object.assign(sun.shadow.camera,{left:-395,right:395,top:320,bottom:-320,near:2,far:950})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.4
  const surface=slab(river,0,-4,0,3000,6,1100,0x443852)
  surface.material.roughness=.23
  for(let i=0;i<18;i++){
   slab(river,-190+6*i,10,0,5.8,6,64,i%2?0x865433:0x966a42)
   if(i%4===0)for(const side of [-1,1])slab(river,-190+6*i,9,side*31,6,35,6,0x573d31)
  }
  for(let i=-10;i<55;i++){
   const x=i*34,z=-198+Math.sin(i*.45)*36
   slab(river,x,0,z-80,38,26,164,0x556a39)
   slab(river,x,3,z,36,12,14,0x92784a)
   for(let j=0;j<3;j++){
    const h=34+(i*i+j*17)%45
    slab(river,x+j*10,21,z-30*j,7,40,7,0x503128)
    for(let l=0;l<3;l++)slab(river,x+j*10,27+h*.4+l*11,z-30*j,42-9*l,24,37-8*l,[0x25573c,0x467543,0x819448][l])
   }
  }
  for(let i=0;i<25;i++){
   const width=84-Math.max(0,Math.abs(i-12)-8)*10
   slab(boat,(i-12)*6,7,0,5.8,12,width,i%2?0xb27845:0xc38c54)
   for(const side of [-1,1])slab(boat,(i-12)*6,14,width*.5*side,6,7,4,0x572d1c)
  }
  slab(boat,-53,22,-13,5,19,6,0x553124)
  const helm=new T.Mesh(new T.TorusGeometry(9,1.7,6,14),new T.MeshBasicMaterial({color:0xe4aa51}))
  helm.position.set(-53,32,-13);boat.add(helm)
  const crew=[['Floatzel',actors.get('Floatzel'),-50,-22],['Tinkaton',player,43,3],...Object.entries(models).map(([n,o],i)=>[n,o,i?9:-21,i?17:-11])]
  const cam=camera.clone()
  const riders=crew.map(([name,obj,x,z])=>{
   const rider=obj.clone();rider.material=obj.material.clone();rider.visible=true;boat.add(rider)
   return {rider,x,z,name}
  })
  const wake=Array.from({length:85},(_,i)=>slab(river,0,0,0,4+i%10,.6,1.3,i%3?0x87c9bf:0xe0f6da))
  river.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=o!==surface;o.receiveShadow=true}})
  rig.subject=riders[1].rider;rig.protected=riders.map(a=>a.rider)
  const ferryCasters=riders.map(c=>c.rider)
  const ferryCast=environmentSpriteShadows(river,renderer,sun,null,{
   surface:'ferry deck',surfaceY:13.12,localDepth:false,
   clipRect:out=>out.set(boat.position.x-73,-35,boat.position.x+73,35)
  })
  river.userData.castSpriteFrame=view=>ferryCast.step(view,riders[1].rider,ferryCasters,[],rig.quality,performance.now())
  let started=false
  document.body.dataset.crew=JSON.stringify(crew.map(a=>a[0]))
  animate(t=>{
   const progress=Math.max(0,t-2.6)
   boat.position.x=progress*33%1190
   const focus=new T.Vector3(boat.position.x,0,-24)
   cam.position.setFromSphericalCoords(480,Math.PI/2-.79,0).add(focus);cam.lookAt(focus)
   riders.forEach(({rider,x,z,name},i)=>{
    const k=i?clamp((t-.25*(i-1))/2):1
    const u=mix(-93-(i-1)*25,x,k),v=mix(0,z,k)
    rider.position.set(u,14,v)
    if(name==='Tinkaton'){
     rider.quaternion.copy(cam.quaternion)
     rider.position.add(new T.Vector3(0,6,0).applyQuaternion(cam.quaternion))
     walk.offset.set(k<1?Math.floor(t*8)%4/4:0,.125)
    }
   })
   wake.forEach((m,i)=>{
    const r=(i*9+t*60)%134
    m.visible=progress>0
    m.position.set(boat.position.x-66-r,.4,(i%2?1:-1)*(19+r*.36+i%7))
    if(i>48){m.visible=true;m.position.set((i*125+t*3)%1900-300,0,i*79%330-146)}
   })
   document.body.dataset.cut=progress?'underway':'boarding'
   sun.target.position.x=boat.position.x;sun.position.set(boat.position.x-275,255,-102)
   rig.seconds=matchMedia('(prefers-reduced-motion: reduce)').matches?0:t
   renderer.shadowMap.needsUpdate=true
   boatHammer.update(riders[1].rider,14)
   reviewFrame(river,cam,480)
   if(progress>.8&&!started){started=true;done()}
  })
 }
 return {run,stop}
}
