import * as T from '../../../../village/three.module.min.js'

const receivers=new WeakMap()
export function footOnPlane(eye,heel,y,out){
 const dy=heel.y-eye.y
 if(Math.abs(dy)<.00001)return out.set(heel.x,y,heel.z)
 const k=(y-eye.y)/dy
 return k>0?out.copy(eye).lerp(heel,k).setY(y):out.set(heel.x,y,heel.z)
}

// The upright depth proxy shares the scene light maps. The ground pass projects
// the same animated alpha silhouette from the rendered heel to the dominant light.

export function environmentSpriteShadows(scene,renderer,sun,path,{surface='ground',bounds=[24,20],deckProjection=true,authoredSpots=false,surfaceY=.32,clipRect=null,canal=false,localDepth=true}={}){

 const [dx,dz]=bounds,nx=dx*2+1,nz=dz*2+1
 const deck=new Uint8Array(nx*nz)
 if(deckProjection&&path)for(let z=-dz;z<=dz;z++)for(let x=-dx;x<=dx;x++)deck[(z+dz)*nx+x+dx]=path(x,z)?255:0
 const boards=new T.DataTexture(deck,nx,nz,T.RedFormat)
 boards.magFilter=boards.minFilter=T.NearestFilter;boards.needsUpdate=true
 const castingSun=new T.Vector3()
 const localCast=new T.Vector3()
 const plane=new T.PlaneGeometry(1,1)
 const eye=new T.Vector3(),heel=new T.Vector3(),foot=new T.Vector3(),leader=new T.Vector3()
 const cameraRight=new T.Vector3(),cameraUp=new T.Vector3(),spriteScale=new T.Vector3()
 const clip=new T.Vector4()
 const scoped=scene.userData

 const tracks=new Map(),images=new WeakMap()
 const lamps=scene.children.filter(o=>o.isPointLight&&o.distance>0)
 const yardLight=new T.SpotLight(0xffac60,0,154,1.02,.64,2)
 yardLight.name='Nearest practical sprite shadow'
 yardLight.castShadow=true
 yardLight.shadow.mapSize.set(512,512)
 yardLight.shadow.camera.near=2
 yardLight.shadow.camera.far=154
 yardLight.shadow.bias=-.00022
 yardLight.shadow.normalBias=.12
 yardLight.shadow.radius=1.65
 yardLight.visible=false
 const authored=authoredSpots?scene.children.filter(o=>o.isSpotLight&&o.castShadow&&o.distance>0):[]
 if(localDepth&&!authoredSpots)scene.add(yardLight,yardLight.target)
 const maskCanvas=document.createElement('canvas')
 const mask=maskCanvas.getContext('2d',{willReadFrequently:true})
 const receiveData={key:{value:null},keyVP:{value:sun.shadow.matrix},keyDir:{value:castingSun},spot:{value:null},spotVP:{value:yardLight.shadow.matrix},spotPoint:{value:yardLight.position},hasSpot:{value:0}}
 const deckVertex=`
 uniform vec3 castDir;uniform float receiverY;varying vec2 vCel;varying vec3 vDeck;
 void main(){
  vCel=uv;
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  // Project the same upright alpha silhouette onto the dock along the key rays.
  // Keep this affine over the whole quad. Clamping just its bottom vertices
  // would interpolate the sole forward even when its world anchor was exact.
  float height=p.y-receiverY;
  vDeck=vec3(p.xz-height*castDir.xz/max(.53,castDir.y),0.).xzy;
  vDeck.y=receiverY;
  gl_Position=projectionMatrix*viewMatrix*vec4(vDeck,1.);
 }`
 const deckFragment=`
 #include <packing>
 uniform sampler2D spriteMap,boardMask,keyMap;uniform mat4 keyMatrix;uniform vec4 boardBounds;
 uniform vec4 cel,groundClip;uniform float edge,hasKey,strength,useMask,useClip,canal;uniform vec2 spritePx;
 varying vec2 vCel;varying vec3 vDeck;
 void main(){
  vec2 tile=floor(vDeck.xz/24.+.5)+boardBounds.xy;
  if(useMask>.5){
   if(any(lessThan(tile,vec2(0.)))||any(greaterThanEqual(tile,boardBounds.zw)))discard;
   if(texture2D(boardMask,(tile+.5)/boardBounds.zw).r<.5)discard;
  }
  if(useClip>.5&&(any(lessThan(vDeck.xz,groundClip.xy))||any(greaterThan(vDeck.xz,groundClip.zw))))discard;
  if(canal>.5&&vDeck.z>631.5&&vDeck.z<796.5&&abs(vDeck.x-320.)>47.5)discard;
  vec2 x=cel.xy+clamp(vCel,vec2(0.),vec2(.99999))*cel.zw;
  vec2 lo=cel.xy+spritePx*.5,hi=cel.xy+cel.zw-spritePx*.5;
  float a=step(edge,texture2D(spriteMap,clamp(x,lo,hi)).a);
  a=(a*3.+step(edge,texture2D(spriteMap,clamp(x+vec2(spritePx.x,0.),lo,hi)).a)+step(edge,texture2D(spriteMap,clamp(x-vec2(spritePx.x,0.),lo,hi)).a))/5.;
  if(a<=0.)discard;
  vec4 p=keyMatrix*vec4(vDeck,1.);
  vec3 shadowUV=p.xyz/p.w;
  float keyHit=1.;
  if(hasKey>.5&&all(greaterThanEqual(shadowUV,vec3(0.)))&&all(lessThanEqual(shadowUV,vec3(1.))))
   keyHit=step(shadowUV.z-.00042,unpackRGBAToDepth(texture2D(keyMap,shadowUV.xy)));
  // Reinforce the same alpha silhouette on flat walking surfaces, where a low-
  // resolution or heavily filled shadow map alone can read as a contact blob.
  gl_FragColor=vec4(.032,.025,.052,a*strength*mix(.80,1.,keyHit));
 }`
 function receiver(m){
  if(receivers.has(m))return receivers.get(m)
  const previous=m.onBeforeCompile,oldKey=m.customProgramCacheKey()
  const data={key:{value:null},keyVP:{value:null},keyDir:{value:new T.Vector3()},spot:{value:null},spotVP:{value:null},spotPoint:{value:new T.Vector3()},hasSpot:{value:0}}
  const inputs={useMap:{value:0},feet:{value:new T.Vector3()},right:{value:new T.Vector3()},size:{value:new T.Vector2()},foot:{value:.5},warm:{value:0},data}

  m.onBeforeCompile=(shader,r)=>{
   previous.call(m,shader,r)
   Object.assign(shader.uniforms,{
    useDockLight:inputs.useMap,dockFeet:inputs.feet,dockRight:inputs.right,dockSize:inputs.size,dockFoot:inputs.foot,dockWarm:inputs.warm,
    dockKey:data.key,dockKeyVP:data.keyVP,dockKeyDir:data.keyDir,
    dockSpot:data.spot,dockSpotVP:data.spotVP,dockSpotPoint:data.spotPoint,dockHasSpot:data.hasSpot
   })
   shader.vertexShader='varying vec2 vDockCel;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvDockCel=uv;')
   shader.fragmentShader=shader.fragmentShader.replace('#include <packing>','')
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 varying vec2 vDockCel;
 uniform float useDockLight,dockFoot,dockWarm,dockHasSpot;
 uniform vec3 dockFeet,dockRight,dockKeyDir,dockSpotPoint;
 uniform vec2 dockSize;
 uniform sampler2D dockKey,dockSpot;
 uniform mat4 dockKeyVP,dockSpotVP;
 #include <packing>
 float dockShade(sampler2D shadowMap,mat4 vp,vec3 pos,vec2 texel){
  vec4 h=vp*vec4(pos,1.);
  vec3 q=h.xyz/h.w;
  if(h.w<=0.||any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;
  float avg=0.;
  for(int i=0;i<5;i++){
   vec2 shift=i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.);
   avg+=step(q.z-.00035,unpackRGBAToDepth(texture2D(shadowMap,q.xy+shift*texel)));
  }
  return avg*.2;
 }
 `).replace('#include <alphahash_fragment>',`#include <alphahash_fragment>
 if(useDockLight>.5){
  vec3 p=dockFeet+dockRight*((vDockCel.x-.5)*dockSize.x)+vec3(0.,max(.18,(vDockCel.y-dockFoot)*dockSize.y),0.);
  // Bias in the light direction, so an actor's own flat caster can't shade itself.
  float sunLit=dockShade(dockKey,dockKeyVP,p+dockKeyDir*3.2,vec2(.00085));
  float lampLit=1.;
  if(dockHasSpot>.5)lampLit=dockShade(dockSpot,dockSpotVP,p+normalize(dockSpotPoint-p)*2.1,vec2(.00195));
  vec3 low=vec3(.42,.48,.65);
  vec3 high=vec3(.91,.86,.83);
  vec3 lightColor=mix(low,high,sunLit)+vec3(.31,.19,.09)*dockWarm*lampLit;
  diffuseColor.rgb*=lightColor;
 }`)
  }
  m.customProgramCacheKey=()=>oldKey+'-grounded-sprite-v3'
  m.needsUpdate=true
  receivers.set(m,inputs);return inputs
 }

 let enabled=true,previous='',last=-Infinity,priorLamp=null,priorSpot=false,active=0,updates=0
 function cel(map,threshold){
  const im=map.image,w=im.width,h=im.height
  const x=Math.round(map.offset.x*w),y=Math.round((1-map.offset.y-map.repeat.y)*h)
  const cw=Math.round(map.repeat.x*w),ch=Math.round(map.repeat.y*h)
  const key=[x,y,cw,ch,threshold].join(':')
  let cells=images.get(im)
  if(!cells)images.set(im,cells=new Map())
  if(cw<1||ch<1)return {footprint:null,key}
  if(!cells.has(key)){
   maskCanvas.width=cw;maskCanvas.height=ch
   mask.drawImage(im,x,y,cw,ch,0,0,cw,ch)
   const bytes=mask.getImageData(0,0,cw,ch).data
   let top=ch,bottom=-1,n=0
   for(let j=0;j<ch;j++)for(let i=0;i<cw;i++)if(bytes[(j*cw+i)*4+3]>=threshold*255){top=Math.min(j,top);bottom=j;n++}
   let xSum=0,footPixels=0
   for(let j=Math.max(0,bottom-1);j<=bottom;j++)for(let i=0;i<cw;i++)if(bytes[(j*cw+i)*4+3]>=threshold*255){xSum+=i+.5;footPixels++}
   const sole=footPixels?xSum/(footPixels*cw)-.5:0
   cells.set(key,n>0?{foot:1-(bottom+.86)/ch,sole,head:1-top/ch,n}:null)
  }
  return {footprint:cells.get(key),key}
 }
 function register(actor){
  const proxy=new T.Mesh(plane,new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false,alphaTest:.35}))
  proxy.name='Animated sprite silhouette'
  proxy.castShadow=true
  proxy.visible=false
  scene.add(proxy)
  const deckShadow=new T.Mesh(plane,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:deckVertex,fragmentShader:deckFragment,uniforms:{castDir:{value:new T.Vector3()},receiverY:{value:surfaceY},useMask:{value:path?1:0},useClip:{value:clipRect?1:0},canal:{value:canal?1:0},groundClip:{value:clip},spriteMap:{value:null},boardMask:{value:boards},boardBounds:{value:new T.Vector4(dx,dz,nx,nz)},keyMap:receiveData.key,
    cel:{value:new T.Vector4()},edge:{value:.35},hasKey:{value:0},strength:{value:0},spritePx:{value:new T.Vector2()}}}))
  deckShadow.name='Grounded atlas silhouette on '+surface
  deckShadow.visible=false
  deckShadow.frustumCulled=false
  deckShadow.renderOrder=8
  scene.add(deckShadow)
  const s={proxy,deckShadow,foot:new T.Vector3(),receiver:null}
  tracks.set(actor,s)
  return s
 }
 function step(view,player,residents,companions,quality,now){
  const lit=enabled,on=lit&&quality===2
  const spots=[]
  castingSun.subVectors(sun.position,sun.target.position).normalize()
  receiveData.key.value=sun.shadow.map?.texture??null
  receiveData.spot.value=yardLight.shadow.map?.texture??null
  view.updateMatrixWorld()
  eye.setFromMatrixPosition(view.matrixWorld)
  cameraRight.setFromMatrixColumn(view.matrixWorld,0);cameraUp.setFromMatrixColumn(view.matrixWorld,1)
  if(clipRect)clipRect(clip)
  player?.getWorldPosition(leader)??leader.copy(eye)
  const px=leader.x,pz=leader.z
  const part=new Set([player,...companions,...residents].filter(Boolean))
  let nearest=null,nd=145*145
  for(const l of (authoredSpots?authored:lamps)){
   const ds=(l.position.x-px)**2+(l.position.z-pz)**2
   if(ds<nd){nearest=l;nd=ds}
  }
  // Avoid a lamp swap when the player dithers close to a tile boundary.
  if(nearest&&priorLamp&&(priorLamp.position.x-px)**2+(priorLamp.position.z-pz)**2<nd+14**2)nearest=priorLamp
  const light=on&&localDepth?nearest:null
  if(light&&!authoredSpots){
   yardLight.position.copy(light.position);yardLight.position.y+=7
   yardLight.target.position.set(light.position.x,0,light.position.z+10)
   yardLight.intensity=Math.min(1180,light.intensity*.55)
   yardLight.visible=true
  }else yardLight.visible=false
  const practical=authoredSpots?light:yardLight
  if(practical){
   receiveData.spot.value=practical.shadow.map?.texture??null
   receiveData.spotVP.value=practical.shadow.matrix
   receiveData.spotPoint.value=practical.position
  }else receiveData.spot.value=null
  const seen=new Set(),d=view.getWorldDirection(lampHueVector),yaw=Math.atan2(-d.x,-d.z)
  receiveData.hasSpot.value=light&&receiveData.spot.value?1:0
  for(const a of part){
   const m=a.material?.map
   if(!m?.image?.width||!m.image.height||!a.material.color)continue
   const inside=lit&&a.visible&&a.material.visible&&!a.userData.noCastShadow
   const state=tracks.get(a)||(inside?register(a):null)
   if(!state)continue
   const p=state.proxy,flat=state.deckShadow
   const rx=state.receiver=receiver(a.material)
   seen.add(a)
   p.visible=flat.visible=false;rx.useMap.value=0
   if(!inside)continue
   const alpha=a.material.alphaTest||.35,{footprint,key}=cel(m,alpha)
   if(!footprint)continue
   a.updateWorldMatrix(true,false);spriteScale.setFromMatrixScale(a.matrixWorld)
   const gw=a.geometry?.parameters?.width||1,gh=a.geometry?.parameters?.height||1
   const w=gw*spriteScale.x,h=gh*spriteScale.y
   if(a.isSprite){
    heel.setFromMatrixPosition(a.matrixWorld)
    const u=(footprint.sole+.5-a.center.x)*w,v=(footprint.foot-a.center.y)*h
    const t=a.material.rotation,c=Math.cos(t),n=Math.sin(t)
    heel.addScaledVector(cameraRight,u*c-v*n).addScaledVector(cameraUp,u*n+v*c)
   }else a.localToWorld(heel.set(footprint.sole*gw,(footprint.foot-.5)*gh,0))
   footOnPlane(eye,heel,surfaceY,foot)
   state.foot.copy(foot)
   const x=foot.x,z=foot.z,close=(x-px)**2+(z-pz)**2<260**2
   let spill=null,weight=0
   for(const l of lamps){
    if(!l.visible||l.intensity<=0)continue
    const range=Math.min(190,l.distance)
    const horizontal=Math.hypot(l.position.x-x,l.position.z-z)
    const d=Math.hypot(horizontal,Math.max(0,l.position.y-surfaceY)*.52)
    const own=l.userData.hammerGlow&&scoped.hammerGlow?.wielder===a
    const k=Math.max(0,1-d/range)*Math.min(1,l.intensity/1400)*(own?.23:1)
    if(k>weight){weight=k;spill=l}
   }
   const keyWeight=T.MathUtils.smoothstep(sun.intensity,.08,1.5)
   const localMix=T.MathUtils.smoothstep(weight/(weight+keyWeight*.28+.023),.24,.85)
   if(spill&&localMix>0){
    localCast.set(spill.position.x-x,Math.max(10,spill.position.y-surfaceY),spill.position.z-z).normalize()
    localCast.lerp(castingSun,1-localMix).normalize()
   }else localCast.copy(castingSun)
   // Rotate only the upper silhouette. The alpha sole stays at the exact
   // intersection of the visible heel's camera ray with the ground plane.
   const keyYaw=Math.atan2(castingSun.x,castingSun.z)
   const lightYaw=Math.atan2(localCast.x,localCast.z),sole=footprint.sole*w
   function place(mesh,yaw){
    mesh.position.set(x-sole*Math.cos(yaw),surfaceY+h*(.5-footprint.foot),z+sole*Math.sin(yaw))
    mesh.rotation.y=yaw;mesh.scale.set(w,h,1)
   }
   place(p,keyYaw);place(flat,lightYaw)
   p.material.map=m;p.material.alphaTest=alpha
   p.visible=on&&close
   // Only the ground projection is drawn when a practical dominates, so its
   // separate low-resolution depth echo can't read as a second foot shadow.
   p.castShadow=localMix<.60
   const presence=Math.max(keyWeight,T.MathUtils.smoothstep(weight,.035,.53))
   flat.visible=close&&deckProjection&&presence>.015
   const u=flat.material.uniforms
   u.spriteMap.value=m;u.edge.value=alpha
   u.cel.value.set(m.offset.x,m.offset.y,m.repeat.x,m.repeat.y)
   u.spritePx.value.set(1/m.image.width,1/m.image.height)
   u.castDir.value.copy(localCast);u.hasKey.value=receiveData.key.value?1:0
   u.strength.value=(.70+localMix*.07)*presence
   if(on&&close)spots.push(`${a.id}:${key}:${x.toFixed(1)}:${z.toFixed(1)}:${w.toFixed(1)}:${h.toFixed(1)}:${p.castShadow}`)
   for(const [k,v] of Object.entries(receiveData))rx.data[k].value=v.value
   rx.useMap.value=receiveData.key.value?1:0
   rx.feet.value.set(x,surfaceY,z);rx.right.value.set(Math.cos(yaw),0,-Math.sin(yaw))
   rx.size.value.set(w,h);rx.foot.value=footprint.foot
   rx.warm.value=T.MathUtils.smoothstep(weight,0,.58)
  }
  for(const [a,s] of tracks)if(!seen.has(a)){
   s.proxy.visible=false;s.deckShadow.visible=false
   if(s.receiver)s.receiver.useMap.value=0
   if(!a.parent){scene.remove(s.proxy,s.deckShadow);s.proxy.material.dispose();s.deckShadow.material.dispose();tracks.delete(a)}
  }
  active=spots.length
  const changed=spots.join('|')+'/'+(light?.id??'')
  if((changed!==previous&&now-last>=85)||priorSpot!==!!light||priorLamp!==light){
   previous=changed;last=now;updates++
   renderer.shadowMap.needsUpdate=true
  }
  priorSpot=!!light;priorLamp=light
  if(localDepth&&!authoredSpots&&scoped.daylight)scoped.daylight.dockFocus=lit&&quality>0
 }
 // Reused for camera-relative yaw; the proxy stands vertically on world up.
 const lampHueVector=new T.Vector3()
 return {step,setEnabled(v){enabled=!!v;last=-Infinity;renderer.shadowMap.needsUpdate=true},inspect:()=>({active,updates,receivers:[...tracks.values()].filter(s=>s.receiver?.useMap.value===1).length,projections:[...tracks.values()].filter(s=>s.deckShadow.visible).length,stamps:[...tracks.values()].filter(s=>s.deckShadow.visible).map(s=>({direction:s.deckShadow.material.uniforms.castDir.value.toArray(),power:s.deckShadow.material.uniforms.strength.value,at:s.deckShadow.position.toArray(),foot:s.foot.toArray()})),lamp:priorLamp?.position.toArray()??null,proxies:[...tracks].filter(([,s])=>s.proxy.visible).map(([a,s])=>({actor:a.id,frame:s.proxy.material.map.offset.toArray(),position:s.proxy.position.toArray(),cutoff:s.proxy.material.alphaTest,aspect:s.proxy.scale.x/s.proxy.scale.y})),sun:!!sun.shadow.map,spot:!!yardLight.shadow.map})}
}
