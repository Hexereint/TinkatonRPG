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
export function makeFinale({scene,camera,player,water,boss,actors,render,squares,distance,motion}){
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
  if(kind==='awakening'||kind==='river'){
   const post=kind==='river',loader=new T.TextureLoader()
   const [atlas,hammer,step]=await Promise.all([
    loader.loadAsync('assets/Dhelmise/sprite/Walk-Anim.png'),
    loader.loadAsync(parent.hammerFile('Attack')).catch(()=>null),
    loader.loadAsync(parent.hammerFile('Walk')).catch(()=>null)
   ])
   if(own!==token){atlas.dispose();hammer?.dispose();step?.dispose();return}
   const base=boss.position.clone(),hero=player.position.clone()
   const baseVisible=boss.visible,baseMap=boss.material.map,heroMap=player.material.map,heroScale=player.scale.clone()
   const baseCamera=camera.position.clone(),baseAngle=camera.quaternion.clone()
   const cels=[0,1,2].map(grounded)
   atlas.colorSpace=T.SRGBColorSpace;atlas.magFilter=atlas.minFilter=T.NearestFilter;atlas.repeat.set(.125,.125)
   if(step){step.colorSpace=T.SRGBColorSpace;step.magFilter=step.minFilter=T.NearestFilter;step.repeat.set(.25,.125)}
   if(hammer){hammer.colorSpace=T.SRGBColorSpace;hammer.magFilter=hammer.minFilter=T.NearestFilter;hammer.repeat.set(1/12,1/8)}
   const fx=new T.Group(),chain=new T.Group(),anchor=new T.Group()
   scene.add(fx);fx.add(chain,anchor)
   for(let i=0;i<12;i++){
    const link=new T.Mesh(new T.TorusGeometry(4,1.15,5,11),new T.MeshStandardMaterial({color:0x8691a1,metalness:.45,roughness:.48}))
    chain.add(link)
   }
   const iron=0x697989
   slab(anchor,0,11,0,5,29,5,iron)
   slab(anchor,0,21,0,19,3,4,iron)
   for(const sign of [-1,1]){
    const fork=slab(anchor,sign*7,0,0,4,17,5,iron);fork.rotation.z=sign*.86
    const tip=slab(anchor,sign*13,6,0,8,4,5,iron);tip.rotation.z=-sign*.7
   }
   const foam=Array.from({length:42},(_,i)=>slab(fx,0,0,0,2+i%4,.6,2,0xaadfdc))
   const pebble=slab(fx,0,0,0,2.2,2.2,2,0x9a8a72)
   const glimmer=new T.PointLight(0xa7cef7,0,80);fx.add(glimmer)
   const beats=post?
    {0:'land',4:'drag',5:'lift',6:'pull',8:'signal',9:'sink',10:'pebble',11:'pebble',12:'drag',16:'wake',22:'pull'}:
    {3:'step',5:'lift',10:'windup',14:'signal',16:'drag',17:'step',18:'rising',19:'pull',24:'attack',25:'evade',29:'drag',30:'warn'}
   let beat=0,since=performance.now()
   const cue=(index)=>{
    beat=index;since=performance.now()
    if(beats[beat])sound?.(beats[beat])
    document.body.dataset.cut=(post?'dhelmise-recovery-':'dhelmise-awakening-')+index
   }
   cleanup=()=>{
    boss.visible=baseVisible;boss.position.copy(base);boss.material.map=baseMap
    delete boss.userData.noCastShadow
    player.position.copy(hero);player.scale.copy(heroScale);player.material.map=heroMap
    camera.position.copy(baseCamera);camera.quaternion.copy(baseAngle)
    delete document.body.dataset.cut;scene.remove(fx)
    fx.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    for(const t of [atlas,hammer,step,...cels])t?.dispose()
   }
   boss.material.map=atlas
   done(cue)
   animate(t=>{
    const dt=Math.max(0,(performance.now()-since)/1000)
    const eased=(n)=>{const k=clamp(dt/n);return k*k*(3-2*k)}
    const waterX=post?-337:-125,waterZ=base.z-18
    let k=0,sink=0,row=0,anchorY=0,swing=0,ripples=0
    if(post){
     k=beat<6?0:beat===6?eased(1.45):1
     sink=beat<9?0:beat===9?eased(1.12):1
     boss.position.set(mix(base.x,waterX,k),2-86*sink,mix(base.z,waterZ,k))
     boss.visible=sink<1
     boss.material.map=beat<4?cels[0]:beat===4&&dt<.65?cels[dt<.28?1:2]:atlas
     row=beat===7?2:beat>=6?6:0
     ripples=beat>=10?beat===10?1:beat===11?2:3:0
     if(beat>=12)water.map.offset.x-=.009
    }else{
     const lift=beat<18?0:beat===18?eased(1.34):1
     k=beat<19?0:beat===19?eased(1.05):1
     boss.position.set(mix(waterX,base.x,k),mix(-84,2,lift),mix(waterZ,base.z,k))
     boss.visible=beat>=18
     boss.material.map=atlas
     row=beat===19?2:beat===24?1:0
     anchorY=beat<18?-43:beat===18?mix(-32,23,eased(.95)):13
     swing=beat===24?Math.sin(eased(.74)*Math.PI):0
     ripples=(beat===17||beat===18)?1:0
    }
    boss.userData.noCastShadow=!boss.visible||boss.position.y<0
    atlas.offset.set(Math.floor((k>0&&k<1?t*8:beat===21?0:t*3)%8)/8,(7-row)/8)
    const raised=post?beat===5:beat===14||beat===29
    const walking=!post&&(beat===3&&dt<.8||beat===17&&dt<.30||beat===25&&dt<.66)
    player.material.map=raised&&hammer?hammer:walking&&step?step:heroMap
    if(raised&&hammer){hammer.offset.set((dt<.28?0:3)/12,3/8);player.scale.set(1.5,112/96,1)}
    else player.scale.copy(heroScale)
    if(walking&&step)step.offset.set(Math.floor(dt*9)%4/4,beat===25?5/8:3/8)
    player.position.copy(hero)
    if(!post&&beat>=3&&beat<29)player.position.z-=18*(beat===3?eased(.8):1)
    if(!post&&beat===5)player.position.y-=5*Math.sin(eased(.7)*Math.PI)
    if(!post&&beat===10)player.position.x+=Math.sin(dt*26)*Math.max(0,1-dt)*1.4
    if(!post&&beat>=25&&beat<29)player.position.x+=32*(beat===25?eased(.66):1)
    // The first stone vanishes without disturbing the water. Only recovery has ripples.
    pebble.visible=!post&&beat===6&&dt<.52
    if(pebble.visible){
     const k=clamp(dt/.52)
     pebble.position.set(hero.x+4+8*k,mix(22,-3,k*k),hero.z-19-32*k)
    }
    const reveal=!post&&beat>=16&&beat<=19
    const focus=new T.Vector3(mix(hero.x,boss.position.x,post?.53:reveal?.72:.42),0,mix(hero.z,boss.position.z,.6)-22)
    camera.position.setFromSphericalCoords(distance*(reveal?.84:1),Math.PI/2-1.14,0).add(focus)
    camera.lookAt(focus)
    player.quaternion.copy(camera.quaternion)
    anchor.visible=!post&&beat>=18&&beat<=24
    chain.visible=anchor.visible
    anchor.position.set(mix(boss.position.x+21,hero.x-9,swing),anchorY+16*swing,mix(boss.position.z,hero.z-9,swing))
    anchor.rotation.set(0,.2,-1.22*swing)
    chain.children.forEach((link,i)=>{
     const a=(i+1)/13
     link.position.set(mix(boss.position.x,anchor.position.x,a),mix(Math.max(2,boss.position.y)+21,anchor.position.y+22,a)-10*Math.sin(Math.PI*a),mix(boss.position.z,anchor.position.z,a))
     link.rotation.set(i%2?1.2:.25,0,a*.8)
    })
    foam.forEach((m,i)=>{
     const angle=i*2.399,layer=Math.floor(i/14)
     m.visible=layer<ripples
     const r=4+((dt*23-layer*9+84)%42)
     m.position.set(waterX+Math.cos(angle)*r,.6,waterZ+Math.sin(angle)*r*.72)
    })
    glimmer.position.copy(hero).add(new T.Vector3(4,29,0))
    glimmer.intensity=(post?beat===8:beat===10||beat===14)?180*Math.max(0,Math.sin(dt*3.2)):0
    scene.userData.hammerGlow?.update(player)
    reviewFrame(scene,camera,distance)
   })
   return
  }
  const river=new T.Scene(),boat=new T.Group(),shore=new T.Group()
  river.background=new T.Color(0x83b8be)
  river.fog=new T.FogExp2(0xb9d9c1,.00093)
  river.add(boat,shore,new T.HemisphereLight(0xfff4d4,0x606984,1.7))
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
   slab(shore,-190+6*i,10,0,5.8,6,64,i%2?0x865433:0x966a42)
   if(i%4===0)for(const side of [-1,1])slab(shore,-190+6*i,9,side*31,6,35,6,0x573d31)
  }
  for(let i=-10;i<14;i++){
   const x=i*34,z=-198+Math.sin(i*.45)*36
   slab(shore,x,0,z-80,38,26,164,0x556a39)
   slab(shore,x,3,z,36,12,14,0x92784a)
   for(let j=0;j<3;j++){
    const h=34+(i*i+j*17)%45
    slab(shore,x+j*10,21,z-30*j,7,40,7,0x503128)
    for(let l=0;l<3;l++)slab(shore,x+j*10,27+h*.4+l*11,z-30*j,42-9*l,24,37-8*l,[0x25573c,0x467543,0x819448][l])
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
   const clips={}
   for(const [action,c] of Object.entries(motion?.()?.clips(obj)||{})){
    if(!['Idle','Walk'].includes(action))continue
    clips[action]={...c,map:c.map.clone()}
   }
   return {rider,x,z,name,clips,scaleX:obj.scale.x,scaleY:obj.scale.y,center:obj.center?.clone()}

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
  const loopEntry=kind==='ferryLoop'
  let lastBoard=-1,underway=false,departed=false
  cleanup=()=>{
   delete document.body.dataset.cut;delete document.body.dataset.crew;delete document.body.dataset.boardWalk
   riders.forEach(({rider,clips})=>{rider.material.dispose();Object.values(clips).forEach(c=>c.map.dispose())})
   river.traverse(o=>{if(o.isMesh&&o!==player){o.geometry?.dispose();o.material?.dispose()}})
   sun.shadow.map?.dispose()
  }
  document.body.dataset.crew=JSON.stringify(crew.map(a=>a[0]))
  animate(elapsed=>{
   const t=loopEntry?elapsed+9:elapsed,progress=Math.max(0,t-2.6)
   const offshore=clamp((t-3)/5),blend=offshore*offshore*(3-2*offshore)
   // Camera and boat settle into fixed relative space. Only wake and shimmer loop.
   boat.position.x=190*(1-Math.exp(-progress/2.6))+85*blend
   shore.position.z=-blend*590
   shore.position.x=-blend*390
   const swell=Math.sin(t*Math.PI/2)
   boat.position.y=blend*swell*1.2
   const focus=new T.Vector3(boat.position.x,0,-24)
   cam.position.setFromSphericalCoords(480,Math.PI/2-.79,0).add(focus);cam.lookAt(focus)
   const boarding=[]
   riders.forEach(({rider,x,z,name,clips,scaleX,scaleY,center},i)=>{
    const start=.25*(i-1),k=i?clamp((t-start)/2):1,walking=i>0&&t>=start&&k<1
    const u=mix(-93-(i-1)*22,x,k),v=mix(0,z,k)
    rider.position.set(u,14,v)
    const c=clips[walking?'Walk':'Idle']
    if(c){
     const unit=clips.Idle||c
     const row=c.rows===8?2:0
     const elapsed=Math.max(0,t-start)*60
     let phase=(walking?elapsed:elapsed*.72)%c.total,f=0
     while(f<c.ticks.length-1&&phase>=c.ticks[f])phase-=c.ticks[f++]
     c.map.offset.set(f/c.ticks.length,1-(row+1)/c.rows)
     rider.material.map=c.map
     if(name==='Tinkaton')rider.scale.set(c.w/80,c.h/96,1)
     else{
      rider.scale.set(scaleY*c.w/unit.h,scaleY*c.h/unit.h,1)
      if(center)rider.center.set(.5,.5+(center.y-.5)*unit.h/c.h)
     }
     if(walking)boarding.push(name+':'+f)
    }
    if(name==='Tinkaton'){
     rider.quaternion.copy(cam.quaternion)
     rider.position.add(new T.Vector3(0,6,0).applyQuaternion(cam.quaternion))
    }
   })
   if(!loopEntry){
    if(boarding.length&&Math.floor(t/.33)!==lastBoard){lastBoard=Math.floor(t/.33);sound?.('board')}
    if(progress>0&&!underway){underway=true;sound?.('wake')}
    if(t>=3.18&&!departed){departed=true;sound?.('departure')}
   }
   document.body.dataset.boardWalk=boarding.join(',')
   wake.forEach((m,i)=>{
    const r=(i*9+t*60)%134
    m.visible=progress>0
    m.position.set(boat.position.x-66-r,.4,(i%2?1:-1)*(19+r*.36+i%7))
    if(i>48){m.visible=true;m.position.set(boat.position.x+(i*125-t*18)%600-300,.45,i*79%330-146)}
   })
   document.body.dataset.cut=blend>=1?'ferry-open-water':progress?'ferry-underway':'ferry-boarding'
   sun.target.position.x=boat.position.x;sun.position.set(boat.position.x-275,255,-102)
   rig.seconds=matchMedia('(prefers-reduced-motion: reduce)').matches?0:t
   renderer.shadowMap.needsUpdate=true
   boatHammer.update(riders[1].rider,14)
   reviewFrame(river,cam,480)
   if((progress>.85||loopEntry)&&!started){started=true;done()}
  })
 }
 return {run,stop}
}
